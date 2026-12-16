const express = require('express');
const cartController = require('../controllers/cartController');
const { requireAuth } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { addCartItemSchema, updateCartItemSchema } = require('../validators/schemas');
const { z } = require('zod');

const router = express.Router();

router.use(requireAuth);

router.get('/', cartController.getCart);
router.post('/items', validate(addCartItemSchema), cartController.addItem);
router.put('/items/:itemId', validate(updateCartItemSchema), cartController.updateItem);
router.delete('/items/:itemId', cartController.removeItem);
router.delete('/', cartController.clearCart);
router.post(
  '/apply-coupon',
  validate({ body: z.object({ code: z.string().trim().min(2).max(50) }) }),
  cartController.applyCoupon
);
router.delete('/remove-coupon', cartController.removeCoupon);

module.exports = router;
