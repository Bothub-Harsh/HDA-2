const cartService = require('../services/cartService');
const { sendSuccess } = require('../utils/errors');

async function getCart(req, res, next) {
  try {
    const cart = await cartService.getFormattedCart(req.user.id);
    return sendSuccess(res, { data: { cart } });
  } catch (err) {
    return next(err);
  }
}

async function addItem(req, res, next) {
  try {
    const cart = await cartService.addItem(req.user.id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Added to cart',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateItem(req, res, next) {
  try {
    const cart = await cartService.updateItemQuantity(
      req.user.id,
      req.params.itemId,
      req.body.quantity
    );
    return sendSuccess(res, {
      message: 'Cart updated',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

async function removeItem(req, res, next) {
  try {
    const cart = await cartService.removeItem(req.user.id, req.params.itemId);
    return sendSuccess(res, {
      message: 'Item removed from cart',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    const cart = await cartService.clearCart(req.user.id);
    return sendSuccess(res, {
      message: 'Cart cleared',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

async function applyCoupon(req, res, next) {
  try {
    const cart = await cartService.applyCoupon(req.user.id, req.body.code);
    return sendSuccess(res, {
      message: 'Coupon applied successfully',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

async function removeCoupon(req, res, next) {
  try {
    const cart = await cartService.removeCoupon(req.user.id);
    return sendSuccess(res, {
      message: 'Coupon removed',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  applyCoupon,
  removeCoupon,
};
