const express = require('express');
const reviewController = require('../controllers/reviewController');
const { requireAuth } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createReviewSchema, uuidSchema } = require('../validators/schemas');
const { z } = require('zod');

const router = express.Router();

router.get(
  '/product/:productId',
  validate({ params: z.object({ productId: uuidSchema }) }),
  reviewController.getProductReviews
);

router.post(
  '/product/:productId',
  requireAuth,
  validate(createReviewSchema),
  reviewController.createProductReview
);

router.delete(
  '/:id',
  requireAuth,
  validate({ params: z.object({ id: uuidSchema }) }),
  reviewController.deleteMyReview
);

module.exports = router;
