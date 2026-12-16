const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const {
  sequelize,
  Order,
  OrderItem,
  Payment,
  Inventory,
  Product,
  Cart,
  CartItem,
} = require('../models');
const {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} = require('../utils/errors');

let razorpayClient = null;

function getRazorpayClient() {
  if (razorpayClient) return razorpayClient;
  if (env.razorpay.mode === 'razorpay') {
    razorpayClient = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return razorpayClient;
}

function generateHmacSignature(razorpayOrderId, razorpayPaymentId) {
  return crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
}

function verifyHmacSignature(razorpayOrderId, razorpayPaymentId, signature) {
  if (!razorpayOrderId || !razorpayPaymentId || !signature) return false;
  const expected = generateHmacSignature(razorpayOrderId, razorpayPaymentId);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

async function createRazorpayOrder(userId, orderId) {
  const order = await Order.findByPk(orderId, {
    include: [{ model: Payment, as: 'payments' }],
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }
  if (order.userId !== userId) {
    throw new ForbiddenError('Access denied for this order');
  }
  if (order.paymentStatus === 'paid') {
    throw new BadRequestError('Order has already been paid');
  }
  if (order.status === 'cancelled') {
    throw new BadRequestError('Cannot initiate payment for a cancelled order');
  }

  // Reuse an existing pending Razorpay order to prevent duplicate gateway orders
  const existingPending = (order.payments || []).find(
    (p) => p.provider === 'razorpay' && p.status === 'created' && p.razorpayOrderId
  );
  if (existingPending) {
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayOrderId: existingPending.razorpayOrderId,
      amount: Math.round(Number(order.totalAmount) * 100),
      currency: env.currency,
      keyId: env.razorpay.keyId,
      mode: env.razorpay.mode,
    };
  }

  const amountPaise = Math.round(Number(order.totalAmount) * 100);
  let gatewayOrder;

  if (env.razorpay.mode === 'razorpay') {
    const client = getRazorpayClient();
    gatewayOrder = await client.orders.create({
      amount: amountPaise,
      currency: env.currency,
      receipt: order.orderNumber,
      notes: {
        internalOrderId: order.id,
        userId,
      },
    });
  } else {
    gatewayOrder = {
      id: `order_sim_${crypto.randomBytes(8).toString('hex')}`,
      amount: amountPaise,
      currency: env.currency,
      receipt: order.orderNumber,
      status: 'created',
    };
  }

  await Payment.create({
    orderId: order.id,
    userId,
    provider: 'razorpay',
    razorpayOrderId: gatewayOrder.id,
    amount: order.totalAmount,
    currency: env.currency,
    status: 'created',
    metadata: {
      mode: env.razorpay.mode,
      receipt: order.orderNumber,
    },
  });

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    razorpayOrderId: gatewayOrder.id,
    amount: amountPaise,
    currency: env.currency,
    keyId: env.razorpay.keyId,
    mode: env.razorpay.mode,
  };
}

/**
 * Generates signed test payment tokens when RAZORPAY_MODE=simulate.
 * Never trusts client-supplied status: client still submits signature to /verify.
 */
async function simulateGatewayCapture(userId, { orderId, razorpayOrderId }) {
  if (env.razorpay.mode !== 'simulate') {
    throw new BadRequestError('Payment simulation is disabled in live Razorpay mode');
  }
  const payment = await Payment.findOne({
    where: { orderId, userId, razorpayOrderId },
  });
  if (!payment) {
    throw new NotFoundError('Payment record not found');
  }
  const razorpayPaymentId = `pay_sim_${crypto.randomBytes(8).toString('hex')}`;
  const razorpaySignature = generateHmacSignature(razorpayOrderId, razorpayPaymentId);

  return {
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature,
  };
}

async function verifyAndCapturePayment(
  userId,
  { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }
) {
  const signatureValid = verifyHmacSignature(
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature
  );

  if (!signatureValid) {
    throw new BadRequestError('Invalid payment signature. Verification failed.');
  }

  return sequelize.transaction(async (t) => {
    const order = await Order.findByPk(orderId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }
    if (order.userId !== userId) {
      throw new ForbiddenError('Access denied for this order');
    }

    const payment = await Payment.findOne({
      where: { orderId: order.id, razorpayOrderId },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!payment) {
      throw new NotFoundError('Payment transaction record not found');
    }

    // Idempotency guard against duplicate callback/verify requests
    if (payment.status === 'captured' && order.paymentStatus === 'paid') {
      return { order, payment, alreadyProcessed: true };
    }

    if (order.status === 'cancelled') {
      throw new BadRequestError('Cannot capture payment for a cancelled order');
    }

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.status = 'captured';
    payment.paidAt = new Date();
    await payment.save({ transaction: t });

    order.paymentStatus = 'paid';
    order.status = 'confirmed';
    await order.save({ transaction: t });

    // Commit reserved inventory and increment product sales counters
    const orderItems = await OrderItem.findAll({ where: { orderId: order.id }, transaction: t });
    for (const item of orderItems) {
      const inventory = await Inventory.findOne({
        where: { productId: item.productId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (inventory) {
        inventory.reservedQuantity = Math.max(0, inventory.reservedQuantity - item.quantity);
        await inventory.save({ transaction: t });
      }
      await Product.increment('soldCount', {
        by: item.quantity,
        where: { id: item.productId },
        transaction: t,
      });
    }

    // Clear user's cart upon verified payment capture
    const cart = await Cart.findOne({ where: { userId }, transaction: t });
    if (cart) {
      await CartItem.destroy({ where: { cartId: cart.id }, transaction: t });
      cart.couponId = null;
      await cart.save({ transaction: t });
    }

    return { order, payment, alreadyProcessed: false };
  });
}

async function markPaymentFailed(userId, { orderId, razorpayOrderId, reason }) {
  return sequelize.transaction(async (t) => {
    const order = await Order.findByPk(orderId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }
    if (order.userId !== userId) {
      throw new ForbiddenError('Access denied');
    }
    if (order.paymentStatus === 'paid') {
      throw new BadRequestError('Cannot mark a paid order as failed');
    }

    if (order.status !== 'cancelled') {
      const orderItems = await OrderItem.findAll({ where: { orderId: order.id }, transaction: t });
      for (const item of orderItems) {
        const inventory = await Inventory.findOne({
          where: { productId: item.productId },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (inventory) {
          inventory.stockQuantity += item.quantity;
          inventory.reservedQuantity = Math.max(0, inventory.reservedQuantity - item.quantity);
          await inventory.save({ transaction: t });
        }
      }
    }

    await Payment.update(
      {
        status: 'failed',
        failureReason: reason || 'Payment cancelled or declined by user',
      },
      {
        where: {
          orderId: order.id,
          ...(razorpayOrderId ? { razorpayOrderId } : {}),
          status: 'created',
        },
        transaction: t,
      }
    );

    order.paymentStatus = 'failed';
    order.status = 'cancelled';
    await order.save({ transaction: t });

    return { orderId: order.id, status: order.status, paymentStatus: order.paymentStatus };
  });
}

function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!signatureHeader || !env.razorpay.webhookSecret) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signatureHeader), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

module.exports = {
  createRazorpayOrder,
  simulateGatewayCapture,
  verifyAndCapturePayment,
  markPaymentFailed,
  verifyHmacSignature,
  generateHmacSignature,
  verifyWebhookSignature,
};
