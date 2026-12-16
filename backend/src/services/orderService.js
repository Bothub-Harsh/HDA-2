const crypto = require('crypto');
const {
  sequelize,
  Order,
  OrderItem,
  Payment,
  Cart,
  CartItem,
  Product,
  ProductImage,
  Inventory,
  Coupon,
} = require('../models');
const { getFileUrl } = require('./storageService');
const { validateCouponEligibility, calculateTotals } = require('./cartService');
const { BadRequestError, ForbiddenError, NotFoundError } = require('../utils/errors');

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `KOVA-${datePart}-${randomPart}`;
}

async function serializeOrder(order) {
  const plain = order.toJSON ? order.toJSON() : { ...order };
  const items = await Promise.all(
    (plain.items || []).map(async (item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      totalPrice: Number(item.totalPrice),
      imageUrl: item.productImageKey ? await getFileUrl(item.productImageKey) : null,
    }))
  );

  return {
    id: plain.id,
    orderNumber: plain.orderNumber,
    userId: plain.userId,
    user: plain.user || undefined,
    status: plain.status,
    paymentStatus: plain.paymentStatus,
    paymentMethod: plain.paymentMethod,
    couponCode: plain.couponCode,
    subtotal: Number(plain.subtotal),
    discountAmount: Number(plain.discountAmount),
    shippingAmount: Number(plain.shippingAmount),
    taxAmount: Number(plain.taxAmount),
    totalAmount: Number(plain.totalAmount),
    shippingAddress: plain.shippingAddress,
    customerNotes: plain.customerNotes,
    trackingNumber: plain.trackingNumber,
    carrier: plain.carrier,
    items,
    payments: plain.payments || [],
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

async function createOrderFromCart(userId, { shippingAddress, paymentMethod = 'razorpay', customerNotes }) {
  return sequelize.transaction(async (t) => {
    const cart = await Cart.findOne({
      where: { userId },
      include: [
        { model: Coupon, as: 'coupon' },
        {
          model: CartItem,
          as: 'items',
          include: [
            {
              model: Product,
              as: 'product',
              include: [{ model: ProductImage, as: 'images' }],
            },
          ],
        },
      ],
      transaction: t,
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      throw new BadRequestError('Your shopping cart is empty');
    }

    const orderItemsData = [];
    for (const cartItem of cart.items) {
      const product = cartItem.product;
      if (!product || !product.isActive) {
        throw new BadRequestError('One or more items in your cart are no longer available');
      }

      // Lock inventory row for atomic verification and reservation
      const inventory = await Inventory.findOne({
        where: { productId: product.id },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!inventory || inventory.stockQuantity < cartItem.quantity) {
        throw new BadRequestError(
          `Insufficient stock for "${product.name}". Available: ${inventory?.stockQuantity ?? 0}`
        );
      }

      inventory.stockQuantity -= cartItem.quantity;
      if (paymentMethod === 'razorpay') {
        inventory.reservedQuantity += cartItem.quantity;
      }
      await inventory.save({ transaction: t });

      if (paymentMethod === 'cod') {
        await Product.increment('soldCount', {
          by: cartItem.quantity,
          where: { id: product.id },
          transaction: t,
        });
      }

      const primaryImg = (product.images || []).sort(
        (a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder
      )[0];

      const unitPrice = Number(product.price);
      const totalPrice = Math.round(unitPrice * cartItem.quantity * 100) / 100;

      orderItemsData.push({
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        productImageKey: primaryImg?.s3Key || null,
        quantity: cartItem.quantity,
        unitPrice,
        totalPrice,
        lineTotal: totalPrice,
      });
    }

    let validCoupon = null;
    const subtotal = orderItemsData.reduce((sum, item) => sum + item.lineTotal, 0);
    if (cart.coupon) {
      validateCouponEligibility(cart.coupon, subtotal);
      validCoupon = cart.coupon;
      await Coupon.increment('usedCount', {
        by: 1,
        where: { id: validCoupon.id },
        transaction: t,
      });
    }

    const totals = calculateTotals(orderItemsData, validCoupon);

    const order = await Order.create(
      {
        orderNumber: generateOrderNumber(),
        userId,
        couponId: validCoupon?.id || null,
        couponCode: validCoupon?.code || null,
        status: paymentMethod === 'cod' ? 'confirmed' : 'pending',
        paymentStatus: 'pending',
        paymentMethod,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        shippingAmount: totals.shippingAmount,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        shippingAddress,
        customerNotes: customerNotes || null,
      },
      { transaction: t }
    );

    await OrderItem.bulkCreate(
      orderItemsData.map(({ lineTotal, ...rest }) => ({
        ...rest,
        orderId: order.id,
      })),
      { transaction: t }
    );

    if (paymentMethod === 'cod') {
      await Payment.create(
        {
          orderId: order.id,
          userId,
          provider: 'cod',
          amount: totals.totalAmount,
          currency: 'INR',
          status: 'created',
          metadata: { method: 'cash_on_delivery' },
        },
        { transaction: t }
      );
      await CartItem.destroy({ where: { cartId: cart.id }, transaction: t });
      await Cart.update({ couponId: null }, { where: { id: cart.id }, transaction: t });
    }

    const createdOrder = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, as: 'items' },
        { model: Payment, as: 'payments' },
      ],
      transaction: t,
    });

    return serializeOrder(createdOrder);
  });
}

async function listUserOrders(userId, { page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const { count, rows } = await Order.findAndCountAll({
    where: { userId },
    include: [
      { model: OrderItem, as: 'items' },
      { model: Payment, as: 'payments' },
    ],
    distinct: true,
    order: [['createdAt', 'DESC']],
    limit: safeLimit,
    offset,
  });

  const items = await Promise.all(rows.map(serializeOrder));
  return { items, page: safePage, limit: safeLimit, total: count };
}

async function getOrderById(orderId, userId, isAdmin = false) {
  const order = await Order.findByPk(orderId, {
    include: [
      { model: OrderItem, as: 'items' },
      { model: Payment, as: 'payments' },
    ],
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }
  if (!isAdmin && order.userId !== userId) {
    throw new ForbiddenError('You do not have permission to view this order');
  }

  return serializeOrder(order);
}

async function cancelOrder(orderId, userId) {
  return sequelize.transaction(async (t) => {
    const order = await Order.findByPk(orderId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }
    if (order.userId !== userId) {
      throw new ForbiddenError('You cannot cancel this order');
    }
    if (!['pending', 'confirmed'].includes(order.status)) {
      throw new BadRequestError('Order cannot be cancelled at its current stage');
    }

    const orderItems = await OrderItem.findAll({ where: { orderId: order.id }, transaction: t });
    for (const item of orderItems) {
      const inventory = await Inventory.findOne({
        where: { productId: item.productId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (inventory) {
        inventory.stockQuantity += item.quantity;
        if (order.paymentStatus === 'pending' && order.paymentMethod === 'razorpay') {
          inventory.reservedQuantity = Math.max(0, inventory.reservedQuantity - item.quantity);
        }
        await inventory.save({ transaction: t });
      }
      if (order.paymentStatus === 'paid' || order.paymentMethod === 'cod') {
        await Product.decrement('soldCount', {
          by: item.quantity,
          where: { id: item.productId },
          transaction: t,
        });
      }
    }

    order.status = 'cancelled';
    if (order.paymentStatus === 'paid') {
      order.paymentStatus = 'refunded';
      await Payment.update(
        { status: 'refunded' },
        { where: { orderId: order.id, status: 'captured' }, transaction: t }
      );
    }
    await order.save({ transaction: t });

    const updated = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, as: 'items' },
        { model: Payment, as: 'payments' },
      ],
      transaction: t,
    });
    return serializeOrder(updated);
  });
}

module.exports = {
  createOrderFromCart,
  listUserOrders,
  getOrderById,
  cancelOrder,
  serializeOrder,
};
