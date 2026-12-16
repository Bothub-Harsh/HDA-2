const { Op } = require('sequelize');
const {
  Product,
  ProductImage,
  Category,
  Inventory,
  Review,
  User,
  Order,
  OrderItem,
} = require('../models');
const { getFileUrl } = require('./storageService');
const { NotFoundError } = require('../utils/errors');

async function serializeProduct(product, { includeReviews = false } = {}) {
  const plain = product.toJSON ? product.toJSON() : { ...product };

  const images = await Promise.all(
    (plain.images || [])
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder)
      .map(async (img) => ({
        id: img.id,
        s3Key: img.s3Key,
        url: await getFileUrl(img.s3Key),
        altText: img.altText || plain.name,
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
      }))
  );

  let category = plain.category || null;
  if (category && category.imageKey) {
    category = {
      ...category,
      imageUrl: await getFileUrl(category.imageKey),
    };
  }

  const stockQuantity = plain.inventory ? Number(plain.inventory.stockQuantity) : 0;
  const reservedQuantity = plain.inventory ? Number(plain.inventory.reservedQuantity) : 0;
  const price = Number(plain.price);
  const compareAtPrice = plain.compareAtPrice ? Number(plain.compareAtPrice) : null;
  const discountPercentage =
    compareAtPrice && compareAtPrice > price
      ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
      : 0;

  const result = {
    id: plain.id,
    name: plain.name,
    slug: plain.slug,
    sku: plain.sku,
    shortDescription: plain.shortDescription,
    description: plain.description,
    price,
    compareAtPrice,
    discountPercentage,
    specifications: plain.specifications || {},
    isFeatured: plain.isFeatured,
    isTrending: plain.isTrending,
    isBestseller: plain.isBestseller,
    isActive: plain.isActive,
    avgRating: Number(plain.avgRating || 0),
    reviewCount: Number(plain.reviewCount || 0),
    soldCount: Number(plain.soldCount || 0),
    categoryId: plain.categoryId,
    category,
    images,
    primaryImage: images[0]?.url || null,
    stockQuantity,
    reservedQuantity,
    lowStockThreshold: plain.inventory ? Number(plain.inventory.lowStockThreshold) : 5,
    inStock: stockQuantity > 0,
    lowStock: stockQuantity > 0 && stockQuantity <= (plain.inventory?.lowStockThreshold ?? 5),
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };

  if (includeReviews && plain.reviews) {
    result.reviews = plain.reviews.map((rev) => ({
      id: rev.id,
      rating: rev.rating,
      title: rev.title,
      comment: rev.comment,
      isVerifiedPurchase: rev.isVerifiedPurchase,
      createdAt: rev.createdAt,
      user: rev.user ? { id: rev.user.id, name: rev.user.name } : null,
    }));
  }

  return result;
}

async function listProducts(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(query.limit) || 12));
  const offset = (page - 1) * limit;

  const where = {};
  if (!query.includeInactive) {
    where.isActive = true;
  }

  if (query.search) {
    const term = `%${query.search.trim()}%`;
    where[Op.or] = [
      { name: { [Op.iLike]: term } },
      { shortDescription: { [Op.iLike]: term } },
      { description: { [Op.iLike]: term } },
      { sku: { [Op.iLike]: term } },
    ];
  }

  if (query.category) {
    const categoryRecord = await Category.findOne({
      where: {
        [Op.or]: [
          ...(isUuid(query.category) ? [{ id: query.category }] : []),
          { slug: query.category },
        ],
      },
    });
    if (!categoryRecord) {
      return { items: [], page, limit, total: 0 };
    }
    const children = await Category.findAll({
      where: { parentId: categoryRecord.id },
      attributes: ['id'],
    });
    const categoryIds = [categoryRecord.id, ...children.map((c) => c.id)];
    where.categoryId = { [Op.in]: categoryIds };
  }

  if (query.minPrice !== undefined && query.minPrice !== '') {
    where.price = { ...(where.price || {}), [Op.gte]: Number(query.minPrice) };
  }
  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    where.price = { ...(where.price || {}), [Op.lte]: Number(query.maxPrice) };
  }

  if (query.featured === 'true' || query.featured === true) where.isFeatured = true;
  if (query.trending === 'true' || query.trending === true) where.isTrending = true;
  if (query.bestseller === 'true' || query.bestseller === true) where.isBestseller = true;

  let order = [['createdAt', 'DESC']];
  switch (query.sort) {
    case 'price_asc':
      order = [['price', 'ASC']];
      break;
    case 'price_desc':
      order = [['price', 'DESC']];
      break;
    case 'popular':
      order = [
        ['soldCount', 'DESC'],
        ['avgRating', 'DESC'],
      ];
      break;
    case 'rating':
      order = [
        ['avgRating', 'DESC'],
        ['reviewCount', 'DESC'],
      ];
      break;
    case 'newest':
    default:
      order = [['createdAt', 'DESC']];
      break;
  }

  const inventoryInclude = {
    model: Inventory,
    as: 'inventory',
    required: query.inStock === 'true' || query.inStock === true,
    ...(query.inStock === 'true' || query.inStock === true
      ? { where: { stockQuantity: { [Op.gt]: 0 } } }
      : {}),
  };

  const { count, rows } = await Product.findAndCountAll({
    where,
    include: [
      { model: Category, as: 'category' },
      { model: ProductImage, as: 'images' },
      inventoryInclude,
    ],
    distinct: true,
    order,
    limit,
    offset,
  });

  const items = await Promise.all(rows.map((row) => serializeProduct(row)));
  return { items, page, limit, total: count };
}

async function getProductBySlugOrId(slugOrId, userId = null) {
  const where = isUuid(slugOrId) ? { id: slugOrId } : { slug: slugOrId };

  const product = await Product.findOne({
    where,
    include: [
      { model: Category, as: 'category' },
      { model: ProductImage, as: 'images' },
      { model: Inventory, as: 'inventory' },
      {
        model: Review,
        as: 'reviews',
        where: { isApproved: true },
        required: false,
        include: [{ model: User, as: 'user', attributes: ['id', 'name'] }],
        order: [['createdAt', 'DESC']],
      },
    ],
  });

  if (!product || !product.isActive) {
    throw new NotFoundError('Product not found');
  }

  const serialized = await serializeProduct(product, { includeReviews: true });

  // Determine whether logged-in user can submit a verified review
  let canReview = false;
  let hasReviewed = false;
  if (userId) {
    const existingReview = await Review.findOne({
      where: { productId: product.id, userId },
    });
    hasReviewed = Boolean(existingReview);

    if (!hasReviewed) {
      const verifiedPurchase = await OrderItem.findOne({
        where: { productId: product.id },
        include: [
          {
            model: Order,
            as: 'order',
            where: {
              userId,
              paymentStatus: 'paid',
              status: { [Op.in]: ['confirmed', 'processing', 'shipped', 'delivered'] },
            },
            required: true,
          },
        ],
      });
      canReview = Boolean(verifiedPurchase);
    }
  }

  return {
    ...serialized,
    viewerContext: { canReview, hasReviewed },
  };
}

async function getRelatedProducts(slugOrId, limit = 4) {
  const where = isUuid(slugOrId) ? { id: slugOrId } : { slug: slugOrId };
  const product = await Product.findOne({ where });
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  const rows = await Product.findAll({
    where: {
      categoryId: product.categoryId,
      id: { [Op.ne]: product.id },
      isActive: true,
    },
    include: [
      { model: Category, as: 'category' },
      { model: ProductImage, as: 'images' },
      { model: Inventory, as: 'inventory' },
    ],
    order: [['soldCount', 'DESC']],
    limit,
  });

  return Promise.all(rows.map((r) => serializeProduct(r)));
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value)
  );
}

module.exports = {
  serializeProduct,
  listProducts,
  getProductBySlugOrId,
  getRelatedProducts,
  isUuid,
};
