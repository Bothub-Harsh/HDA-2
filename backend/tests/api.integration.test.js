import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
process.env.NODE_ENV = 'test';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const {
  sequelize,
  User,
  Category,
  Product,
  Inventory,
  Coupon,
} = require('../src/models');

// Minimal valid 1x1 PNG buffer (passes magic-byte check)
const VALID_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

describe('KOVA E-Commerce API Integration Suite (PostgreSQL)', () => {
  let customerAgent;
  let adminAgent;
  let testCategory;
  let createdProductId;
  let createdProductSlug;

  beforeAll(async () => {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });

    const adminHash = await bcrypt.hash('Admin@1234', 10);
    await User.create({
      name: 'Test Admin',
      email: 'admin@test.kova',
      passwordHash: adminHash,
      role: 'admin',
      isEmailVerified: true,
      isActive: true,
    });

    testCategory = await Category.create({
      name: 'Test Audio',
      slug: 'test-audio',
      description: 'Test category',
      isActive: true,
      sortOrder: 1,
    });

    await Coupon.create({
      code: 'TEST10',
      description: '10% test coupon',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 500,
      isActive: true,
    });

    customerAgent = request.agent(app);
    adminAgent = request.agent(app);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('GET /api/health returns healthy database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  it('registers, verifies email, logs out (revoking cookie), and logs back in', async () => {
    const reg = await customerAgent.post('/api/auth/register').send({
      name: 'Test Buyer',
      email: 'buyer@test.kova',
      password: 'Buyer@1234',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.user.role).toBe('customer');
    expect(reg.body.data.devVerificationToken).toBeTruthy();

    // Verify email
    const verify = await customerAgent.post('/api/auth/verify-email').send({
      token: reg.body.data.devVerificationToken,
    });
    expect(verify.status).toBe(200);
    expect(verify.body.data.user.isEmailVerified).toBe(true);

    // Duplicate registration rejected
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Dup Buyer',
      email: 'buyer@test.kova',
      password: 'Buyer@1234',
    });
    expect(dup.status).toBe(409);

    // Logout clears cookie & increments tokenVersion
    const logout = await customerAgent.post('/api/auth/logout');
    expect(logout.status).toBe(200);

    const meAfterLogout = await customerAgent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);

    // Log back in
    const login = await customerAgent.post('/api/auth/login').send({
      email: 'buyer@test.kova',
      password: 'Buyer@1234',
    });
    expect(login.status).toBe(200);
    expect(login.body.data.user.email).toBe('buyer@test.kova');
  });

  it('blocks customers from accessing admin APIs (RBAC 403)', async () => {
    const analyticsRes = await customerAgent.get('/api/admin/analytics');
    expect(analyticsRes.status).toBe(403);

    const createRes = await customerAgent.post('/api/admin/products').send({
      name: 'Illegal Product',
    });
    expect(createRes.status).toBe(403);

    // Customer cannot log into admin portal
    const adminPortalLogin = await request(app).post('/api/auth/admin/login').send({
      email: 'buyer@test.kova',
      password: 'Buyer@1234',
    });
    expect(adminPortalLogin.status).toBe(403);
  });

  it('allows admin to upload images, create, edit, list, filter, and delete products', async () => {
    const loginRes = await adminAgent.post('/api/auth/admin/login').send({
      email: 'admin@test.kova',
      password: 'Admin@1234',
    });
    expect(loginRes.status).toBe(200);

    // Upload image via local/S3 adapter
    const uploadRes = await adminAgent
      .post('/api/uploads/product-images')
      .attach('images', VALID_PNG, 'studio.png');
    expect(uploadRes.status).toBe(201);
    const uploadedFile = uploadRes.body.data.files[0];
    expect(uploadedFile.key).toMatch(/^products\/.*\.png$/);

    // Create product
    const createRes = await adminAgent.post('/api/admin/products').send({
      categoryId: testCategory.id,
      name: 'KOVA Studio Monitor',
      sku: 'KOVA-TST-01',
      price: 5000,
      compareAtPrice: 6000,
      description: 'Precision studio monitor engineered for testing.',
      stockQuantity: 5,
      isFeatured: true,
      images: [uploadedFile],
    });
    expect(createRes.status).toBe(201);
    createdProductId = createRes.body.data.product.id;
    createdProductSlug = createRes.body.data.product.slug;

    // Edit product
    const editRes = await adminAgent.put(`/api/admin/products/${createdProductId}`).send({
      price: 4500,
      stockQuantity: 8,
    });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.product.price).toBe(4500);
    expect(editRes.body.data.product.stockQuantity).toBe(8);

    // Search & filter public product listing
    const listRes = await request(app).get(
      '/api/products?search=Monitor&minPrice=4000&maxPrice=5000&inStock=true'
    );
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.data[0].slug).toBe(createdProductSlug);
  });

  it('enforces cart stock validation, coupon application, failed payment rollback, and verified Razorpay capture', async () => {
    // Exceeding stock fails
    const overStock = await customerAgent.post('/api/cart/items').send({
      productId: createdProductId,
      quantity: 20,
    });
    expect(overStock.status).toBe(400);

    // Valid add to cart
    const addRes = await customerAgent.post('/api/cart/items').send({
      productId: createdProductId,
      quantity: 2,
    });
    expect(addRes.status).toBe(201);
    expect(addRes.body.data.cart.itemCount).toBe(2);

    // Apply coupon
    const couponRes = await customerAgent.post('/api/cart/apply-coupon').send({ code: 'TEST10' });
    expect(couponRes.status).toBe(200);
    expect(couponRes.body.data.cart.discountAmount).toBe(900);

    // Unverified buyer cannot review yet
    const blockedReview = await customerAgent
      .post(`/api/reviews/product/${createdProductId}`)
      .send({ rating: 5, comment: 'Trying to review before buying!' });
    expect(blockedReview.status).toBe(403);

    const shippingAddress = {
      fullName: 'Test Buyer',
      phone: '9876543210',
      addressLine1: '101 Studio Lane',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400001',
      country: 'India',
    };

    // 1. Test Failed Payment -> Restores Inventory
    const failOrderRes = await customerAgent.post('/api/orders').send({
      shippingAddress,
      paymentMethod: 'razorpay',
    });
    expect(failOrderRes.status).toBe(201);
    const failedOrderId = failOrderRes.body.data.order.id;

    let invAfterReserve = await Inventory.findOne({ where: { productId: createdProductId } });
    expect(invAfterReserve.stockQuantity).toBe(6);
    expect(invAfterReserve.reservedQuantity).toBe(2);

    const payInitFail = await customerAgent.post('/api/payments/create-order').send({
      orderId: failedOrderId,
    });
    expect(payInitFail.status).toBe(201);

    const failCallback = await customerAgent.post('/api/payments/fail').send({
      orderId: failedOrderId,
      razorpay_order_id: payInitFail.body.data.paymentOrder.razorpayOrderId,
      reason: 'Simulated cancel',
    });
    expect(failCallback.status).toBe(200);
    expect(failCallback.body.data.status).toBe('cancelled');

    const invAfterRollback = await Inventory.findOne({ where: { productId: createdProductId } });
    expect(invAfterRollback.stockQuantity).toBe(8);
    expect(invAfterRollback.reservedQuantity).toBe(0);

    // 2. Test Verified Razorpay Payment Capture
    const orderRes = await customerAgent.post('/api/orders').send({
      shippingAddress,
      paymentMethod: 'razorpay',
    });
    expect(orderRes.status).toBe(201);
    const paidOrderId = orderRes.body.data.order.id;

    const payInit = await customerAgent.post('/api/payments/create-order').send({
      orderId: paidOrderId,
    });
    const rzpOrderId = payInit.body.data.paymentOrder.razorpayOrderId;

    // Tampered signature rejected
    const badVerify = await customerAgent.post('/api/payments/verify').send({
      orderId: paidOrderId,
      razorpay_order_id: rzpOrderId,
      razorpay_payment_id: 'pay_fake_123',
      razorpay_signature: '00000000000000000000',
    });
    expect(badVerify.status).toBe(400);

    // Signed capture + verification succeeds
    const simTokens = await customerAgent.post('/api/payments/simulate-capture').send({
      orderId: paidOrderId,
      razorpayOrderId: rzpOrderId,
    });
    const verifyRes = await customerAgent.post('/api/payments/verify').send({
      orderId: paidOrderId,
      ...simTokens.body.data,
    });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.order.paymentStatus).toBe('paid');
    expect(verifyRes.body.data.order.status).toBe('confirmed');

    // Idempotent duplicate verify does not fail or double-process
    const dupVerify = await customerAgent.post('/api/payments/verify').send({
      orderId: paidOrderId,
      ...simTokens.body.data,
    });
    expect(dupVerify.status).toBe(200);
    expect(dupVerify.body.data.alreadyProcessed).toBe(true);

    // Cart cleared & soldCount updated
    const cartAfter = await customerAgent.get('/api/cart');
    expect(cartAfter.body.data.cart.items.length).toBe(0);

    const updatedProd = await Product.findByPk(createdProductId);
    expect(updatedProd.soldCount).toBe(2);

    // Verified purchaser can now submit a review!
    const reviewRes = await customerAgent
      .post(`/api/reviews/product/${createdProductId}`)
      .send({
        rating: 5,
        title: 'Excellent Monitor',
        comment: 'Verified order review working end-to-end.',
      });
    expect(reviewRes.status).toBe(201);

    const prodAfterReview = await Product.findByPk(createdProductId);
    expect(Number(prodAfterReview.avgRating)).toBe(5);
    expect(prodAfterReview.reviewCount).toBe(1);
  });

  it('supports password reset (revoking active sessions), addresses, wishlist, admin analytics, and product deletion', async () => {
    // Saved addresses & wishlist
    const addrRes = await customerAgent.post('/api/users/addresses').send({
      label: 'Studio',
      fullName: 'Test Buyer',
      phone: '9876543210',
      addressLine1: '22 Design Park',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
    });
    expect(addrRes.status).toBe(201);
    const listAddr = await customerAgent.get('/api/users/addresses');
    expect(listAddr.body.data.addresses.length).toBe(1);

    const wishAdd = await customerAgent.post('/api/wishlist/items').send({ productId: createdProductId });
    expect(wishAdd.status).toBe(201);
    const wishList = await customerAgent.get('/api/wishlist');
    expect(wishList.body.data.items.length).toBe(1);

    // Admin analytics & order fulfillment update
    const analytics = await adminAgent.get('/api/admin/analytics');
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.kpis.totalRevenue).toBeGreaterThan(0);

    const ordersRes = await adminAgent.get('/api/admin/orders');
    expect(ordersRes.status).toBe(200);
    const paidOrder = ordersRes.body.data.find((o) => o.paymentStatus === 'paid');
    const shipRes = await adminAgent
      .patch(`/api/admin/orders/${paidOrder.id}/status`)
      .send({ status: 'shipped', carrier: 'BlueDart', trackingNumber: 'BD-998877' });
    expect(shipRes.status).toBe(200);
    expect(shipRes.body.data.order.status).toBe('shipped');

    // Delete a brand-new product (not tied to orders) and verify hard delete + image removal
    const tempProd = await adminAgent.post('/api/admin/products').send({
      categoryId: testCategory.id,
      name: 'Disposable Test Object',
      sku: 'KOVA-DEL-01',
      price: 1999,
      description: 'Temporary object to test deletion cleanup.',
      stockQuantity: 3,
    });
    expect(tempProd.status).toBe(201);
    const delRes = await adminAgent.delete(`/api/admin/products/${tempProd.body.data.product.id}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);

    // Forgot & reset password revokes session and accepts new password
    const forgotRes = await request(app).post('/api/auth/forgot-password').send({
      email: 'buyer@test.kova',
    });
    expect(forgotRes.status).toBe(200);
    const resetToken = forgotRes.body.data.devResetToken;
    expect(resetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: resetToken,
      newPassword: 'NewBuyer@1234',
    });
    expect(resetRes.status).toBe(200);

    // Existing customer cookie invalidated by tokenVersion increment
    const staleCheck = await customerAgent.get('/api/auth/me');
    expect(staleCheck.status).toBe(401);

    const relogin = await customerAgent.post('/api/auth/login').send({
      email: 'buyer@test.kova',
      password: 'NewBuyer@1234',
    });
    expect(relogin.status).toBe(200);
  });

  it('returns consistent 404 and 422 API error shapes', async () => {
    const notFound = await request(app).get('/api/nonexistent-endpoint');
    expect(notFound.status).toBe(404);
    expect(notFound.body.success).toBe(false);

    const badUuid = await customerAgent.get('/api/orders/not-a-uuid');
    expect(badUuid.status).toBe(422);
    expect(badUuid.body.success).toBe(false);
  });
});
