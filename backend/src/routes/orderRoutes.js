const express = require('express');
const orderController = require('../controllers/orderController');
const { requireAuth } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createOrderSchema, uuidSchema } = require('../validators/schemas');
const { z } = require('zod');

const router = express.Router();

router.use(requireAuth);

router.post('/', validate(createOrderSchema), orderController.createOrder);
router.get('/', orderController.listMyOrders);
router.get('/:id', validate({ params: z.object({ id: uuidSchema }) }), orderController.getMyOrder);
router.post(
  '/:id/cancel',
  validate({ params: z.object({ id: uuidSchema }) }),
  orderController.cancelMyOrder
);

module.exports = router;
