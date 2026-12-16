const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  adminProductSchema,
  adminCategorySchema,
  adminCouponSchema,
  adminOrderStatusSchema,
  uuidSchema,
} = require('../validators/schemas');
const { z } = require('zod');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/analytics', adminController.getAnalytics);

// Products
router.get('/products', adminController.listProducts);
router.post('/products', validate(adminProductSchema), adminController.createProduct);
router.put(
  '/products/:id',
  validate({
    params: z.object({ id: uuidSchema }),
    body: adminProductSchema.body.partial(),
  }),
  adminController.updateProduct
);
router.delete(
  '/products/:id',
  validate({ params: z.object({ id: uuidSchema }) }),
  adminController.deleteProduct
);
router.delete(
  '/products/:id/images/:imageId',
  validate({ params: z.object({ id: uuidSchema, imageId: uuidSchema }) }),
  adminController.deleteProductImage
);
router.patch(
  '/products/:id/images/:imageId/primary',
  validate({ params: z.object({ id: uuidSchema, imageId: uuidSchema }) }),
  adminController.setPrimaryProductImage
);

// Categories
router.get('/categories', adminController.listCategories);
router.post('/categories', validate(adminCategorySchema), adminController.createCategory);
router.put(
  '/categories/:id',
  validate({
    params: z.object({ id: uuidSchema }),
    body: adminCategorySchema.body.partial(),
  }),
  adminController.updateCategory
);
router.delete(
  '/categories/:id',
  validate({ params: z.object({ id: uuidSchema }) }),
  adminController.deleteCategory
);

// Inventory
router.get('/inventory', adminController.listInventory);
router.patch(
  '/inventory/:productId',
  validate({
    params: z.object({ productId: uuidSchema }),
    body: z.object({
      stockQuantity: z.coerce.number().int().min(0).optional(),
      lowStockThreshold: z.coerce.number().int().min(0).optional(),
      warehouseLocation: z.string().trim().max(100).optional(),
    }),
  }),
  adminController.updateInventory
);

// Orders
router.get('/orders', adminController.listOrders);
router.patch('/orders/:id/status', validate(adminOrderStatusSchema), adminController.updateOrderStatus);

// Customers
router.get('/customers', adminController.listCustomers);
router.get(
  '/customers/:id',
  validate({ params: z.object({ id: uuidSchema }) }),
  adminController.getCustomerDetails
);
router.patch(
  '/customers/:id/status',
  validate({
    params: z.object({ id: uuidSchema }),
    body: z.object({ isActive: z.boolean() }),
  }),
  adminController.toggleCustomerStatus
);

// Coupons
router.get('/coupons', adminController.listCoupons);
router.post('/coupons', validate(adminCouponSchema), adminController.createCoupon);
router.put(
  '/coupons/:id',
  validate({
    params: z.object({ id: uuidSchema }),
    body: adminCouponSchema.body.partial(),
  }),
  adminController.updateCoupon
);
router.delete(
  '/coupons/:id',
  validate({ params: z.object({ id: uuidSchema }) }),
  adminController.deleteCoupon
);

// Reviews
router.get('/reviews', adminController.listReviews);
router.patch(
  '/reviews/:id/approval',
  validate({
    params: z.object({ id: uuidSchema }),
    body: z.object({ isApproved: z.boolean() }),
  }),
  adminController.updateReviewApproval
);
router.delete(
  '/reviews/:id',
  validate({ params: z.object({ id: uuidSchema }) }),
  adminController.deleteReview
);

// Payments
router.get('/payments', adminController.listPayments);

module.exports = router;
