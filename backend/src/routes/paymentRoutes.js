const express = require('express');
const paymentController = require('../controllers/paymentController');
const { requireAuth } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { verifyPaymentSchema, uuidSchema } = require('../validators/schemas');
const { z } = require('zod');

const router = express.Router();

router.post('/webhook', paymentController.webhookHandler);

router.use(requireAuth);

router.get('/config', paymentController.getPaymentConfig);
router.post(
  '/create-order',
  validate({ body: z.object({ orderId: uuidSchema }) }),
  paymentController.createPaymentOrder
);
router.post(
  '/simulate-capture',
  validate({
    body: z.object({
      orderId: uuidSchema,
      razorpayOrderId: z.string().min(5),
    }),
  }),
  paymentController.simulatePaymentCapture
);
router.post('/verify', validate(verifyPaymentSchema), paymentController.verifyPayment);
router.post(
  '/fail',
  validate({
    body: z.object({
      orderId: uuidSchema,
      razorpay_order_id: z.string().optional(),
      reason: z.string().max(300).optional(),
    }),
  }),
  paymentController.failPayment
);

module.exports = router;
