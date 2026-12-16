const orderService = require('../services/orderService');
const { sendPaginated, sendSuccess } = require('../utils/errors');

async function createOrder(req, res, next) {
  try {
    const order = await orderService.createOrderFromCart(req.user.id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Order created successfully',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
}

async function listMyOrders(req, res, next) {
  try {
    const result = await orderService.listUserOrders(req.user.id, req.query);
    return sendPaginated(res, result);
  } catch (err) {
    return next(err);
  }
}

async function getMyOrder(req, res, next) {
  try {
    const order = await orderService.getOrderById(
      req.params.id,
      req.user.id,
      req.user.role === 'admin'
    );
    return sendSuccess(res, { data: { order } });
  } catch (err) {
    return next(err);
  }
}

async function cancelMyOrder(req, res, next) {
  try {
    const order = await orderService.cancelOrder(req.params.id, req.user.id);
    return sendSuccess(res, {
      message: 'Order cancelled and inventory restored',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createOrder,
  listMyOrders,
  getMyOrder,
  cancelMyOrder,
};
