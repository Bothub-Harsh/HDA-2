const { Op } = require('sequelize');
const { sequelize, Review, Product, Order, OrderItem, User } = require('../models');
const { recalculateProductRating } = require('../services/adminService');
const {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  sendSuccess,
} = require('../utils/errors');

async function getProductReviews(req, res, next) {
  try {
    const reviews = await Review.findAll({
      where: { productId: req.params.productId, isApproved: true },
      include: [{ model: User, as: 'user', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']],
    });
    return sendSuccess(res, { data: { reviews } });
  } catch (err) {
    return next(err);
  }
}

async function createProductReview(req, res, next) {
  try {
    const { productId } = req.params;
    const product = await Product.findByPk(productId);
    if (!product || !product.isActive) {
      throw new NotFoundError('Product not found');
    }

    const existing = await Review.findOne({
      where: { productId, userId: req.user.id },
    });
    if (existing) {
      throw new ConflictError('You have already reviewed this product');
    }

    // Strict verified-purchaser enforcement
    const verifiedOrderItem = await OrderItem.findOne({
      where: { productId },
      include: [
        {
          model: Order,
          as: 'order',
          where: {
            userId: req.user.id,
            paymentStatus: 'paid',
            status: { [Op.in]: ['confirmed', 'processing', 'shipped', 'delivered'] },
          },
          required: true,
        },
      ],
    });

    if (!verifiedOrderItem) {
      throw new ForbiddenError(
        'Only verified purchasers who have paid for this product can submit a review'
      );
    }

    const created = await sequelize.transaction(async (t) => {
      const review = await Review.create(
        {
          productId,
          userId: req.user.id,
          orderId: verifiedOrderItem.orderId,
          rating: req.body.rating,
          title: req.body.title || null,
          comment: req.body.comment,
          isVerifiedPurchase: true,
          isApproved: true,
        },
        { transaction: t }
      );
      await recalculateProductRating(productId, t);
      return review;
    });

    const full = await Review.findByPk(created.id, {
      include: [{ model: User, as: 'user', attributes: ['id', 'name'] }],
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Thank you for your verified review!',
      data: { review: full },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteMyReview(req, res, next) {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) throw new NotFoundError('Review not found');
    if (review.userId !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not allowed to delete this review');
    }

    await sequelize.transaction(async (t) => {
      const productId = review.productId;
      await review.destroy({ transaction: t });
      await recalculateProductRating(productId, t);
    });

    return sendSuccess(res, { message: 'Review deleted' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProductReviews,
  createProductReview,
  deleteMyReview,
};
