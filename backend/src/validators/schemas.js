const { z } = require('zod');

const uuidSchema = z.string().uuid('Invalid UUID format');

const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    email: z.string().trim().email('Valid email address is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100)
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    phone: z.string().trim().max(30).optional().nullable(),
  }),
};

const loginSchema = {
  body: z.object({
    email: z.string().trim().email('Valid email is required'),
    password: z.string().min(1, 'Password is required'),
  }),
};

const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().email('Valid email is required'),
  }),
};

const resetPasswordSchema = {
  body: z.object({
    token: z.string().min(10, 'Reset token is required'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain an uppercase letter')
      .regex(/[0-9]/, 'Password must contain a number'),
  }),
};

const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(30).optional().nullable(),
  }),
};

const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[0-9]/, 'Must contain a number'),
  }),
};

const addressSchema = {
  body: z.object({
    label: z.string().trim().min(1).max(60).default('Home'),
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(7).max(30),
    addressLine1: z.string().trim().min(4).max(255),
    addressLine2: z.string().trim().max(255).optional().nullable(),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(4).max(20),
    country: z.string().trim().min(2).max(80).default('India'),
    isDefault: z.boolean().optional().default(false),
  }),
};

const addCartItemSchema = {
  body: z.object({
    productId: uuidSchema,
    quantity: z.coerce.number().int().min(1).max(25).default(1),
  }),
};

const updateCartItemSchema = {
  params: z.object({ itemId: uuidSchema }),
  body: z.object({
    quantity: z.coerce.number().int().min(0).max(25),
  }),
};

const createOrderSchema = {
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2).max(120),
      phone: z.string().trim().min(7).max(30),
      addressLine1: z.string().trim().min(4).max(255),
      addressLine2: z.string().trim().max(255).optional().nullable(),
      city: z.string().trim().min(2).max(100),
      state: z.string().trim().min(2).max(100),
      postalCode: z.string().trim().min(4).max(20),
      country: z.string().trim().min(2).max(80).default('India'),
    }),
    paymentMethod: z.enum(['razorpay', 'cod']).default('razorpay'),
    customerNotes: z.string().trim().max(500).optional().nullable(),
  }),
};

const verifyPaymentSchema = {
  body: z.object({
    orderId: uuidSchema,
    razorpay_order_id: z.string().min(5),
    razorpay_payment_id: z.string().min(5),
    razorpay_signature: z.string().min(10),
  }),
};

const createReviewSchema = {
  params: z.object({ productId: uuidSchema }),
  body: z.object({
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().min(2).max(150).optional().nullable(),
    comment: z.string().trim().min(5, 'Please write at least 5 characters').max(2000),
  }),
};

const couponValidateSchema = {
  body: z.object({
    code: z.string().trim().min(2).max(50),
    subtotal: z.coerce.number().min(0),
  }),
};

const adminProductSchema = {
  body: z.object({
    categoryId: uuidSchema,
    name: z.string().trim().min(2).max(200),
    slug: z.string().trim().max(220).optional(),
    sku: z.string().trim().min(2).max(80),
    shortDescription: z.string().trim().max(400).optional().nullable(),
    description: z.string().trim().min(10),
    price: z.coerce.number().positive(),
    compareAtPrice: z.coerce.number().positive().optional().nullable(),
    specifications: z.record(z.any()).optional().default({}),
    isFeatured: z.boolean().optional().default(false),
    isTrending: z.boolean().optional().default(false),
    isBestseller: z.boolean().optional().default(false),
    isActive: z.boolean().optional().default(true),
    stockQuantity: z.coerce.number().int().min(0).default(0),
    lowStockThreshold: z.coerce.number().int().min(0).default(5),
    warehouseLocation: z.string().trim().max(100).optional(),
    images: z
      .array(
        z.object({
          key: z.string().min(1),
          altText: z.string().optional(),
          mimeType: z.string().optional(),
          size: z.number().optional(),
        })
      )
      .optional(),
  }),
};

const adminCategorySchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120),
    slug: z.string().trim().max(140).optional(),
    description: z.string().trim().max(1000).optional().nullable(),
    imageKey: z.string().trim().max(500).optional().nullable(),
    parentId: uuidSchema.optional().nullable(),
    isActive: z.boolean().optional().default(true),
    sortOrder: z.coerce.number().int().optional().default(0),
  }),
};

const adminCouponSchema = {
  body: z.object({
    code: z.string().trim().min(2).max(50),
    description: z.string().trim().max(255).optional().nullable(),
    discountType: z.enum(['percentage', 'fixed']),
    discountValue: z.coerce.number().positive(),
    minOrderAmount: z.coerce.number().min(0).optional().default(0),
    maxDiscountAmount: z.coerce.number().positive().optional().nullable(),
    usageLimit: z.coerce.number().int().positive().optional().nullable(),
    startsAt: z.string().datetime().optional().nullable(),
    expiresAt: z.string().datetime().optional().nullable(),
    isActive: z.boolean().optional().default(true),
  }),
};

const adminOrderStatusSchema = {
  params: z.object({ id: uuidSchema }),
  body: z.object({
    status: z.enum([
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded',
    ]),
    trackingNumber: z.string().trim().max(120).optional().nullable(),
    carrier: z.string().trim().max(100).optional().nullable(),
  }),
};

const newsletterSchema = {
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address'),
  }),
};

module.exports = {
  uuidSchema,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
  addressSchema,
  addCartItemSchema,
  updateCartItemSchema,
  createOrderSchema,
  verifyPaymentSchema,
  createReviewSchema,
  couponValidateSchema,
  adminProductSchema,
  adminCategorySchema,
  adminCouponSchema,
  adminOrderStatusSchema,
  newsletterSchema,
};
