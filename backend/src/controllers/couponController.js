const { Coupon } = require('../models');
const { validateCouponEligibility, calculateCouponDiscount } = require('../services/cartService');
const { sendSuccess } = require('../utils/errors');

async function validateCoupon(req, res, next) {
  try {
    const code = req.body.code.trim().toUpperCase();
    const subtotal = Number(req.body.subtotal || 0);

    const coupon = await Coupon.findOne({ where: { code } });
    validateCouponEligibility(coupon, subtotal);
    const discountAmount = calculateCouponDiscount(coupon, subtotal);

    return sendSuccess(res, {
      message: 'Coupon is valid',
      data: {
        coupon: {
          id: coupon.id,
          code: coupon.code,
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: Number(coupon.discountValue),
        },
        discountAmount,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { validateCoupon };
