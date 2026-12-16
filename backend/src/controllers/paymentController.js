const env = require('../config/env');
const paymentService = require('../services/paymentService');
const orderService = require('../services/orderService');
const { sendSuccess, BadRequestError } = require('../utils/errors');

async function getPaymentConfig(req, res) {
  return sendSuccess(res, {
    data: {
      provider: 'razorpay',
      mode: env.razorpay.mode,
      keyId: env.razorpay.keyId,
      currency: env.currency,
    },
  });
}

async function createPaymentOrder(req, res, next) {
  try {
    const gatewayOrder = await paymentService.createRazorpayOrder(
      req.user.id,
      req.body.orderId
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Payment order initialized',
      data: { paymentOrder: gatewayOrder },
    });
  } catch (err) {
    return next(err);
  }
}

async function simulatePaymentCapture(req, res, next) {
  try {
    const simulatedPayload = await paymentService.simulateGatewayCapture(req.user.id, {
      orderId: req.body.orderId,
      razorpayOrderId: req.body.razorpayOrderId,
    });
    return sendSuccess(res, {
      message: 'Simulated Razorpay checkout authorized',
      data: simulatedPayload,
    });
  } catch (err) {
    return next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const result = await paymentService.verifyAndCapturePayment(req.user.id, {
      orderId: req.body.orderId,
      razorpayOrderId: req.body.razorpay_order_id,
      razorpayPaymentId: req.body.razorpay_payment_id,
      razorpaySignature: req.body.razorpay_signature,
    });
    const order = await orderService.getOrderById(result.order.id, req.user.id, true);
    return sendSuccess(res, {
      message: result.alreadyProcessed
        ? 'Payment already verified'
        : 'Payment verified and order confirmed',
      data: { order, alreadyProcessed: result.alreadyProcessed },
    });
  } catch (err) {
    return next(err);
  }
}

async function failPayment(req, res, next) {
  try {
    const result = await paymentService.markPaymentFailed(req.user.id, {
      orderId: req.body.orderId,
      razorpayOrderId: req.body.razorpay_order_id,
      reason: req.body.reason,
    });
    return sendSuccess(res, {
      message: 'Payment marked as failed and inventory restored',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function webhookHandler(req, res, next) {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);
    if (!paymentService.verifyWebhookSignature(rawBody, signature)) {
      throw new BadRequestError('Invalid webhook signature');
    }
    return sendSuccess(res, { message: 'Webhook acknowledged' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPaymentConfig,
  createPaymentOrder,
  simulatePaymentCapture,
  verifyPayment,
  failPayment,
  webhookHandler,
};
