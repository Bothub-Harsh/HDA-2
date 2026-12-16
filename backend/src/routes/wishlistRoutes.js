const express = require('express');
const wishlistController = require('../controllers/wishlistController');
const { requireAuth } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { uuidSchema } = require('../validators/schemas');
const { z } = require('zod');

const router = express.Router();

router.use(requireAuth);

router.get('/', wishlistController.getWishlist);
router.post(
  '/items',
  validate({ body: z.object({ productId: uuidSchema }) }),
  wishlistController.addToWishlist
);
router.delete(
  '/items/:productId',
  validate({ params: z.object({ productId: uuidSchema }) }),
  wishlistController.removeFromWishlist
);

module.exports = router;
