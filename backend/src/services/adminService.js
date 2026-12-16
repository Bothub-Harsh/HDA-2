const { Op, fn, col } = require('sequelize');
const {
  sequelize,
  User,
  Address,
  Category,
  Product,
  ProductImage,
  Inventory,
  Order,
  OrderItem,
  Payment,
  Review,
  Coupon,
} = require('../models');
const { deleteFile, getFileUrl } = require('./storageService');
const { serializeProduct } = require('./productService');
const { serializeOrder } = require('./orderService');
const { BadRequestError, ConflictError, NotFoundError } = require('../utils/errors');

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function getAnalytics() {
  const [
    totalCustomers,
    totalProducts,
    totalOrders,
    paidOrders,
    recentOrdersRows,
    lowStockRows,
    allCategories,
  ] = await Promise.all([
    User.count({ where: { role: 'customer' } }),
    Product.count(),
    Order.count(),
    Order.findAll({
      where: {
        status: { [Op.ne]: 'cancelled' },
        [Op.or]: [{ paymentStatus: 'paid' }, { paymentMethod: 'cod' }],
      },
      attributes: ['id', 'totalAmount', 'paymentStatus', 'status', 'createdAt'],
      order: [['createdAt', 'ASC']],
    }),
    Order.findAll({
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        { model: OrderItem, as: 'items' },
      ],
      order: [['createdAt', 'DESC']],
      limit: 8,
    }),
    Inventory.findAll({
      where: sequelize.where(col('stock_quantity'), Op.lte, col('low_stock_threshold')),
      include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'sku', 'slug', 'price'] }],
      order: [['stockQuantity', 'ASC']],
      limit: 10,
    }),
    Category.findAll({ attributes: ['id', 'name'] }),
  ]);

  const totalRevenue = paidOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0);

  // Build last 14 days sales chart series
  const chartMap = new Map();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    chartMap.set(key, {
      date: key,
      label: d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      revenue: 0,
      orders: 0,
    });
  }

  for (const ord of paidOrders) {
    const key = new Date(ord.createdAt).toISOString().slice(0, 10);
    if (chartMap.has(key)) {
      const entry = chartMap.get(key);
      entry.revenue += Number(ord.totalAmount);
      entry.orders += 1;
    }
  }

  // Category revenue distribution
  const categoryStatsRows = await OrderItem.findAll({
    include: [
      {
        model: Order,
        as: 'order',
        where: { status: { [Op.ne]: 'cancelled' } },
        attributes: [],
      },
      {
        model: Product,
        as: 'product',
        attributes: ['categoryId'],
      },
    ],
  });

  const catNameById = new Map(allCategories.map((c) => [c.id, c.name]));
  const catRevMap = new Map();
  for (const item of categoryStatsRows) {
    const catId = item.product?.categoryId;
    const name = catNameById.get(catId) || 'Other';
    catRevMap.set(name, (catRevMap.get(name) || 0) + Number(item.totalPrice));
  }

  const categoryBreakdown = Array.from(catRevMap.entries())
    .map(([name, revenue]) => ({ name, revenue: Math.round(revenue) }))
    .sort((a, b) => b.revenue - a.revenue);

  const statusCountsRows = await Order.findAll({
    attributes: ['status', [fn('COUNT', col('id')), 'count']],
    group: ['status'],
  });
  const orderStatusBreakdown = statusCountsRows.reduce((acc, row) => {
    acc[row.status] = Number(row.get('count'));
    return acc;
  }, {});

  const recentOrders = await Promise.all(recentOrdersRows.map(serializeOrder));

  return {
    kpis: {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      totalCustomers,
      totalProducts,
      lowStockCount: lowStockRows.length,
    },
    salesChart: Array.from(chartMap.values()),
    categoryBreakdown,
    orderStatusBreakdown,
    recentOrders,
    lowStockAlerts: lowStockRows.map((inv) => ({
      productId: inv.productId,
      name: inv.product?.name,
      sku: inv.product?.sku,
      stockQuantity: inv.stockQuantity,
      lowStockThreshold: inv.lowStockThreshold,
      warehouseLocation: inv.warehouseLocation,
    })),
  };
}

async function adminListProducts(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 15));
  const offset = (page - 1) * limit;

  const where = {};
  if (query.search) {
    const term = `%${query.search.trim()}%`;
    where[Op.or] = [{ name: { [Op.iLike]: term } }, { sku: { [Op.iLike]: term } }];
  }
  if (query.categoryId) {
    where.categoryId = query.categoryId;
  }

  const { count, rows } = await Product.findAndCountAll({
    where,
    include: [
      { model: Category, as: 'category' },
      { model: ProductImage, as: 'images' },
      { model: Inventory, as: 'inventory' },
    ],
    distinct: true,
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  const items = await Promise.all(rows.map((r) => serializeProduct(r)));
  return { items, page, limit, total: count };
}

async function createProduct(payload) {
  const category = await Category.findByPk(payload.categoryId);
  if (!category) {
    throw new BadRequestError('Selected category does not exist');
  }

  const slug = payload.slug ? slugify(payload.slug) : `${slugify(payload.name)}-${Date.now().toString(36).slice(-4)}`;
  const sku = payload.sku.trim().toUpperCase();

  const existingSku = await Product.findOne({ where: { sku } });
  if (existingSku) throw new ConflictError('A product with this SKU already exists');

  const product = await sequelize.transaction(async (t) => {
    const created = await Product.create(
      {
        categoryId: payload.categoryId,
        name: payload.name.trim(),
        slug,
        sku,
        shortDescription: payload.shortDescription || null,
        description: payload.description,
        price: payload.price,
        compareAtPrice: payload.compareAtPrice || null,
        specifications: payload.specifications || {},
        isFeatured: Boolean(payload.isFeatured),
        isTrending: Boolean(payload.isTrending),
        isBestseller: Boolean(payload.isBestseller),
        isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
      },
      { transaction: t }
    );

    await Inventory.create(
      {
        productId: created.id,
        stockQuantity: payload.stockQuantity ?? 0,
        lowStockThreshold: payload.lowStockThreshold ?? 5,
        warehouseLocation: payload.warehouseLocation || 'MAIN-WH-01',
      },
      { transaction: t }
    );

    if (Array.isArray(payload.images) && payload.images.length > 0) {
      await ProductImage.bulkCreate(
        payload.images.map((img, idx) => ({
          productId: created.id,
          s3Key: img.key,
          altText: img.altText || created.name,
          isPrimary: idx === 0,
          sortOrder: idx,
          mimeType: img.mimeType || null,
          fileSize: img.size || null,
        })),
        { transaction: t }
      );
    }

    return created;
  });

  const full = await Product.findByPk(product.id, {
    include: [
      { model: Category, as: 'category' },
      { model: ProductImage, as: 'images' },
      { model: Inventory, as: 'inventory' },
    ],
  });
  return serializeProduct(full);
}

async function updateProduct(productId, payload) {
  const product = await Product.findByPk(productId, {
    include: [{ model: Inventory, as: 'inventory' }],
  });
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  await sequelize.transaction(async (t) => {
    const updates = {};
    const fields = [
      'categoryId',
      'name',
      'shortDescription',
      'description',
      'price',
      'compareAtPrice',
      'specifications',
      'isFeatured',
      'isTrending',
      'isBestseller',
      'isActive',
    ];
    for (const f of fields) {
      if (payload[f] !== undefined) updates[f] = payload[f];
    }
    if (payload.sku) updates.sku = payload.sku.trim().toUpperCase();
    if (payload.slug) updates.slug = slugify(payload.slug);

    await product.update(updates, { transaction: t });

    if (
      payload.stockQuantity !== undefined ||
      payload.lowStockThreshold !== undefined ||
      payload.warehouseLocation !== undefined
    ) {
      if (product.inventory) {
        await product.inventory.update(
          {
            ...(payload.stockQuantity !== undefined ? { stockQuantity: payload.stockQuantity } : {}),
            ...(payload.lowStockThreshold !== undefined
              ? { lowStockThreshold: payload.lowStockThreshold }
              : {}),
            ...(payload.warehouseLocation !== undefined
              ? { warehouseLocation: payload.warehouseLocation }
              : {}),
          },
          { transaction: t }
        );
      } else {
        await Inventory.create(
          {
            productId: product.id,
            stockQuantity: payload.stockQuantity ?? 0,
            lowStockThreshold: payload.lowStockThreshold ?? 5,
            warehouseLocation: payload.warehouseLocation || 'MAIN-WH-01',
          },
          { transaction: t }
        );
      }
    }

    if (Array.isArray(payload.images) && payload.images.length > 0) {
      const existingCount = await ProductImage.count({
        where: { productId: product.id },
        transaction: t,
      });
      await ProductImage.bulkCreate(
        payload.images.map((img, idx) => ({
          productId: product.id,
          s3Key: img.key,
          altText: img.altText || product.name,
          isPrimary: existingCount === 0 && idx === 0,
          sortOrder: existingCount + idx,
          mimeType: img.mimeType || null,
          fileSize: img.size || null,
        })),
        { transaction: t }
      );
    }
  });

  const full = await Product.findByPk(product.id, {
    include: [
      { model: Category, as: 'category' },
      { model: ProductImage, as: 'images' },
      { model: Inventory, as: 'inventory' },
    ],
  });
  return serializeProduct(full);
}

async function deleteProduct(productId) {
  const product = await Product.findByPk(productId, {
    include: [{ model: ProductImage, as: 'images' }],
  });
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  const orderRefs = await OrderItem.count({ where: { productId } });
  const keysToDelete = (product.images || []).map((img) => img.s3Key);

  if (orderRefs > 0) {
    // Soft-archive if historical orders reference this product (keeps order history intact)
    await product.update({ isActive: false });
    return { archived: true, deleted: false };
  }

  await product.destroy();
  await Promise.all(keysToDelete.map((key) => deleteFile(key)));
  return { archived: false, deleted: true };
}

async function deleteProductImage(productId, imageId) {
  const image = await ProductImage.findOne({ where: { id: imageId, productId } });
  if (!image) throw new NotFoundError('Product image not found');

  const key = image.s3Key;
  const wasPrimary = image.isPrimary;
  await image.destroy();
  await deleteFile(key);

  if (wasPrimary) {
    const nextImg = await ProductImage.findOne({
      where: { productId },
      order: [['sortOrder', 'ASC']],
    });
    if (nextImg) {
      nextImg.isPrimary = true;
      await nextImg.save();
    }
  }
  return { deleted: true };
}

async function setPrimaryProductImage(productId, imageId) {
  const image = await ProductImage.findOne({ where: { id: imageId, productId } });
  if (!image) throw new NotFoundError('Product image not found');

  await sequelize.transaction(async (t) => {
    await ProductImage.update({ isPrimary: false }, { where: { productId }, transaction: t });
    await image.update({ isPrimary: true }, { transaction: t });
  });
  return { updated: true };
}

async function createCategory(payload) {
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.name);
  const created = await Category.create({
    name: payload.name.trim(),
    slug,
    description: payload.description || null,
    imageKey: payload.imageKey || null,
    parentId: payload.parentId || null,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
    sortOrder: payload.sortOrder ?? 0,
  });
  return {
    ...created.toJSON(),
    imageUrl: created.imageKey ? await getFileUrl(created.imageKey) : null,
  };
}

async function updateCategory(id, payload) {
  const category = await Category.findByPk(id);
  if (!category) throw new NotFoundError('Category not found');

  if (payload.imageKey && category.imageKey && payload.imageKey !== category.imageKey) {
    await deleteFile(category.imageKey);
  }

  await category.update({
    ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
    ...(payload.slug !== undefined ? { slug: slugify(payload.slug) } : {}),
    ...(payload.description !== undefined ? { description: payload.description } : {}),
    ...(payload.imageKey !== undefined ? { imageKey: payload.imageKey } : {}),
    ...(payload.parentId !== undefined ? { parentId: payload.parentId || null } : {}),
    ...(payload.isActive !== undefined ? { isActive: Boolean(payload.isActive) } : {}),
    ...(payload.sortOrder !== undefined ? { sortOrder: payload.sortOrder } : {}),
  });

  return {
    ...category.toJSON(),
    imageUrl: category.imageKey ? await getFileUrl(category.imageKey) : null,
  };
}

async function deleteCategory(id) {
  const category = await Category.findByPk(id);
  if (!category) throw new NotFoundError('Category not found');
  const productCount = await Product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    throw new BadRequestError('Cannot delete a category that still has assigned products');
  }
  if (category.imageKey) await deleteFile(category.imageKey);
  await category.destroy();
  return { deleted: true };
}

async function listInventory(query = {}) {
  const where = {};
  if (query.lowStockOnly === 'true') {
    where[Op.and] = [sequelize.where(col('stock_quantity'), Op.lte, col('low_stock_threshold'))];
  }
  const rows = await Inventory.findAll({
    where,
    include: [
      {
        model: Product,
        as: 'product',
        attributes: ['id', 'name', 'sku', 'slug', 'price', 'isActive'],
        include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }],
      },
    ],
    order: [['stockQuantity', 'ASC']],
  });
  return rows;
}

async function updateInventory(productId, payload) {
  const inventory = await Inventory.findOne({ where: { productId } });
  if (!inventory) throw new NotFoundError('Inventory record not found');
  await inventory.update({
    ...(payload.stockQuantity !== undefined ? { stockQuantity: payload.stockQuantity } : {}),
    ...(payload.lowStockThreshold !== undefined
      ? { lowStockThreshold: payload.lowStockThreshold }
      : {}),
    ...(payload.warehouseLocation !== undefined
      ? { warehouseLocation: payload.warehouseLocation }
      : {}),
  });
  return inventory;
}

async function adminListOrders(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 15));
  const offset = (page - 1) * limit;

  const where = {};
  if (query.status) where.status = query.status;
  if (query.paymentStatus) where.paymentStatus = query.paymentStatus;
  if (query.search) {
    where.orderNumber = { [Op.iLike]: `%${query.search.trim()}%` };
  }

  const { count, rows } = await Order.findAndCountAll({
    where,
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
      { model: OrderItem, as: 'items' },
      { model: Payment, as: 'payments' },
    ],
    distinct: true,
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  const items = await Promise.all(rows.map(serializeOrder));
  return { items, page, limit, total: count };
}

async function updateOrderStatus(orderId, { status, trackingNumber, carrier }) {
  return sequelize.transaction(async (t) => {
    const order = await Order.findByPk(orderId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!order) throw new NotFoundError('Order not found');
    const orderItems = await OrderItem.findAll({ where: { orderId: order.id }, transaction: t });

    const prevStatus = order.status;
    if (
      ['cancelled', 'refunded'].includes(status) &&
      !['cancelled', 'refunded'].includes(prevStatus)
    ) {
      for (const item of orderItems) {
        const inv = await Inventory.findOne({
          where: { productId: item.productId },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (inv) {
          inv.stockQuantity += item.quantity;
          if (order.paymentStatus === 'pending' && order.paymentMethod === 'razorpay') {
            inv.reservedQuantity = Math.max(0, inv.reservedQuantity - item.quantity);
          }
          await inv.save({ transaction: t });
        }
      }
      if (status === 'refunded' && order.paymentStatus === 'paid') {
        order.paymentStatus = 'refunded';
        await Payment.update(
          { status: 'refunded' },
          { where: { orderId: order.id, status: 'captured' }, transaction: t }
        );
      }
    }

    if (status === 'delivered' && order.paymentMethod === 'cod' && order.paymentStatus === 'pending') {
      order.paymentStatus = 'paid';
      await Payment.update(
        { status: 'captured', paidAt: new Date() },
        { where: { orderId: order.id, provider: 'cod' }, transaction: t }
      );
    }

    order.status = status;
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
    if (carrier !== undefined) order.carrier = carrier;
    await order.save({ transaction: t });

    const updated = await Order.findByPk(order.id, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        { model: OrderItem, as: 'items' },
        { model: Payment, as: 'payments' },
      ],
      transaction: t,
    });
    return serializeOrder(updated);
  });
}

async function adminListCustomers(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 15));
  const offset = (page - 1) * limit;

  const where = { role: 'customer' };
  if (query.search) {
    const term = `%${query.search.trim()}%`;
    where[Op.or] = [{ name: { [Op.iLike]: term } }, { email: { [Op.iLike]: term } }];
  }

  const { count, rows } = await User.findAndCountAll({
    where,
    include: [
      {
        model: Order,
        as: 'orders',
        attributes: ['id', 'totalAmount', 'paymentStatus', 'status'],
      },
    ],
    distinct: true,
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  const items = rows.map((u) => {
    const orders = u.orders || [];
    const totalSpent = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      isEmailVerified: u.isEmailVerified,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
      orderCount: orders.length,
      totalSpent: Math.round(totalSpent * 100) / 100,
    };
  });

  return { items, page, limit, total: count };
}

async function adminGetCustomerDetails(userId) {
  const customer = await User.findOne({
    where: { id: userId, role: 'customer' },
    include: [
      { model: Address, as: 'addresses' },
      {
        model: Order,
        as: 'orders',
        include: [{ model: OrderItem, as: 'items' }],
      },
    ],
    order: [[{ model: Order, as: 'orders' }, 'createdAt', 'DESC']],
  });
  if (!customer) throw new NotFoundError('Customer not found');
  return customer;
}

async function toggleCustomerStatus(userId, isActive) {
  const customer = await User.findOne({ where: { id: userId, role: 'customer' } });
  if (!customer) throw new NotFoundError('Customer not found');
  customer.isActive = Boolean(isActive);
  if (!customer.isActive) customer.tokenVersion += 1;
  await customer.save();
  return customer;
}

async function listCoupons() {
  return Coupon.findAll({ order: [['createdAt', 'DESC']] });
}

async function createCoupon(payload) {
  const code = payload.code.trim().toUpperCase();
  const existing = await Coupon.findOne({ where: { code } });
  if (existing) throw new ConflictError('Coupon code already exists');
  return Coupon.create({
    ...payload,
    code,
  });
}

async function updateCoupon(id, payload) {
  const coupon = await Coupon.findByPk(id);
  if (!coupon) throw new NotFoundError('Coupon not found');
  await coupon.update({
    ...payload,
    ...(payload.code ? { code: payload.code.trim().toUpperCase() } : {}),
  });
  return coupon;
}

async function deleteCoupon(id) {
  const coupon = await Coupon.findByPk(id);
  if (!coupon) throw new NotFoundError('Coupon not found');
  await coupon.destroy();
  return { deleted: true };
}

async function adminListReviews(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const offset = (page - 1) * limit;

  const { count, rows } = await Review.findAndCountAll({
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
      { model: Product, as: 'product', attributes: ['id', 'name', 'slug'] },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  return { items: rows, page, limit, total: count };
}

async function recalculateProductRating(productId, transaction) {
  const stats = await Review.findOne({
    where: { productId, isApproved: true },
    attributes: [
      [fn('AVG', col('rating')), 'avgRating'],
      [fn('COUNT', col('id')), 'reviewCount'],
    ],
    transaction,
  });

  const avgRating = stats?.get('avgRating') ? Number(Number(stats.get('avgRating')).toFixed(2)) : 0;
  const reviewCount = Number(stats?.get('reviewCount') || 0);
  await Product.update({ avgRating, reviewCount }, { where: { id: productId }, transaction });
}

async function updateReviewApproval(reviewId, isApproved) {
  return sequelize.transaction(async (t) => {
    const review = await Review.findByPk(reviewId, { transaction: t });
    if (!review) throw new NotFoundError('Review not found');
    review.isApproved = Boolean(isApproved);
    await review.save({ transaction: t });
    await recalculateProductRating(review.productId, t);
    return review;
  });
}

async function adminDeleteReview(reviewId) {
  return sequelize.transaction(async (t) => {
    const review = await Review.findByPk(reviewId, { transaction: t });
    if (!review) throw new NotFoundError('Review not found');
    const productId = review.productId;
    await review.destroy({ transaction: t });
    await recalculateProductRating(productId, t);
    return { deleted: true };
  });
}

async function adminListPayments(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const offset = (page - 1) * limit;

  const where = {};
  if (query.status) where.status = query.status;

  const { count, rows } = await Payment.findAndCountAll({
    where,
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
      { model: Order, as: 'order', attributes: ['id', 'orderNumber', 'status', 'totalAmount'] },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  return { items: rows, page, limit, total: count };
}

module.exports = {
  getAnalytics,
  adminListProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  deleteProductImage,
  setPrimaryProductImage,
  createCategory,
  updateCategory,
  deleteCategory,
  listInventory,
  updateInventory,
  adminListOrders,
  updateOrderStatus,
  adminListCustomers,
  adminGetCustomerDetails,
  toggleCustomerStatus,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  adminListReviews,
  updateReviewApproval,
  adminDeleteReview,
  adminListPayments,
  recalculateProductRating,
};
