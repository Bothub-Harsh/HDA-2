const { Cart, CartItem, Product, ProductImage, Inventory, Coupon } = require('../models');
const { getFileUrl } = require('./storageService');
const { findOrCreateRecord } = require('../utils/dbHelpers');
const { BadRequestError, NotFoundError } = require('../utils/errors');

const FREE_SHIPPING_THRESHOLD = 2999;
const STANDARD_SHIPPING_FEE = 149;
const TAX_RATE = 0.12;

function validateCouponEligibility(coupon, subtotal) {
  if (!coupon || !coupon.isActive) {
    throw new BadRequestError('Coupon code is invalid or inactive');
  }
  const now = Date.now();
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > now) {
    throw new BadRequestError('This coupon is not active yet');
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now) {
    throw new BadRequestError('This coupon has expired');
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new BadRequestError('This coupon has reached its maximum usage limit');
  }
  const minAmount = Number(coupon.minOrderAmount || 0);
  if (subtotal < minAmount) {
    throw new BadRequestError(`Minimum order amount of ₹${minAmount.toLocaleString('en-IN')} required`);
  }
}

function calculateCouponDiscount(coupon, subtotal) {
  if (!coupon || subtotal <= 0) return 0;
  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = (subtotal * Number(coupon.discountValue)) / 100;
    if (coupon.maxDiscountAmount) {
      discount = Math.min(discount, Number(coupon.maxDiscountAmount));
    }
  } else {
    discount = Number(coupon.discountValue);
  }
  return Math.min(subtotal, Math.round(discount * 100) / 100);
}

function calculateTotals(items, coupon = null) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal), 0);
  let discountAmount = 0;
  let validCoupon = null;

  if (coupon && subtotal > 0) {
    try {
      validateCouponEligibility(coupon, subtotal);
      discountAmount = calculateCouponDiscount(coupon, subtotal);
      validCoupon = {
        id: coupon.id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        description: coupon.description,
      };
    } catch {
      discountAmount = 0;
      validCoupon = null;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingAmount =
    items.length === 0 ? 0 : discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const taxAmount = Math.round(discountedSubtotal * TAX_RATE);
  const totalAmount = Math.round((discountedSubtotal + shippingAmount + taxAmount) * 100) / 100;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount,
    shippingAmount,
    taxAmount,
    totalAmount,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    amountToFreeShipping: Math.max(0, FREE_SHIPPING_THRESHOLD - discountedSubtotal),
    coupon: validCoupon,
  };
}

async function getOrCreateCart(userId) {
  const [cart] = await findOrCreateRecord(Cart, { userId }, { userId });
  return cart;
}

async function getFormattedCart(userId) {
  const cart = await getOrCreateCart(userId);
  const fullCart = await Cart.findByPk(cart.id, {
    include: [
      { model: Coupon, as: 'coupon' },
      {
        model: CartItem,
        as: 'items',
        include: [
          {
            model: Product,
            as: 'product',
            include: [
              { model: ProductImage, as: 'images' },
              { model: Inventory, as: 'inventory' },
            ],
          },
        ],
      },
    ],
    order: [[{ model: CartItem, as: 'items' }, 'createdAt', 'ASC']],
  });

  const items = await Promise.all(
    (fullCart.items || [])
      .filter((ci) => ci.product && ci.product.isActive)
      .map(async (ci) => {
        const sortedImgs = (ci.product.images || []).sort(
          (a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder
        );
        const primaryImg = sortedImgs[0];
        const imageUrl = primaryImg ? await getFileUrl(primaryImg.s3Key) : null;
        const unitPrice = Number(ci.product.price);
        const stockQuantity = Number(ci.product.inventory?.stockQuantity ?? 0);
        const lineTotal = Math.round(unitPrice * ci.quantity * 100) / 100;

        return {
          id: ci.id,
          productId: ci.productId,
          slug: ci.product.slug,
          name: ci.product.name,
          sku: ci.product.sku,
          quantity: ci.quantity,
          unitPrice,
          compareAtPrice: ci.product.compareAtPrice ? Number(ci.product.compareAtPrice) : null,
          lineTotal,
          imageUrl,
          stockQuantity,
          isAvailable: stockQuantity >= ci.quantity,
        };
      })
  );

  const summary = calculateTotals(items, fullCart.coupon);
  return {
    id: fullCart.id,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    items,
    ...summary,
  };
}

async function addItem(userId, { productId, quantity = 1 }) {
  const product = await Product.findByPk(productId, {
    include: [{ model: Inventory, as: 'inventory' }],
  });

  if (!product || !product.isActive) {
    throw new NotFoundError('Product not found or unavailable');
  }

  const available = Number(product.inventory?.stockQuantity ?? 0);
  if (available <= 0) {
    throw new BadRequestError('This product is currently out of stock');
  }

  const cart = await getOrCreateCart(userId);
  const existingItem = await CartItem.findOne({
    where: { cartId: cart.id, productId },
  });

  const nextQty = (existingItem ? existingItem.quantity : 0) + quantity;
  if (nextQty > available) {
    throw new BadRequestError(`Only ${available} unit(s) available in stock`);
  }

  if (existingItem) {
    existingItem.quantity = nextQty;
    existingItem.unitPrice = product.price;
    await existingItem.save();
  } else {
    await CartItem.create({
      cartId: cart.id,
      productId,
      quantity,
      unitPrice: product.price,
    });
  }

  return getFormattedCart(userId);
}

async function updateItemQuantity(userId, itemId, quantity) {
  const cart = await getOrCreateCart(userId);
  const item = await CartItem.findOne({
    where: { id: itemId, cartId: cart.id },
    include: [{ model: Product, as: 'product', include: [{ model: Inventory, as: 'inventory' }] }],
  });

  if (!item) {
    throw new NotFoundError('Cart item not found');
  }

  if (quantity <= 0) {
    await item.destroy();
    return getFormattedCart(userId);
  }

  const available = Number(item.product?.inventory?.stockQuantity ?? 0);
  if (quantity > available) {
    throw new BadRequestError(`Only ${available} unit(s) available in stock`);
  }

  item.quantity = quantity;
  item.unitPrice = item.product.price;
  await item.save();

  return getFormattedCart(userId);
}

async function removeItem(userId, itemId) {
  const cart = await getOrCreateCart(userId);
  const deleted = await CartItem.destroy({
    where: { id: itemId, cartId: cart.id },
  });
  if (!deleted) {
    throw new NotFoundError('Cart item not found');
  }
  return getFormattedCart(userId);
}

async function clearCart(userId) {
  const cart = await getOrCreateCart(userId);
  await CartItem.destroy({ where: { cartId: cart.id } });
  cart.couponId = null;
  await cart.save();
  return getFormattedCart(userId);
}

async function applyCoupon(userId, code) {
  const cart = await getFormattedCart(userId);
  if (cart.items.length === 0) {
    throw new BadRequestError('Add items to your cart before applying a coupon');
  }

  const coupon = await Coupon.findOne({
    where: { code: code.trim().toUpperCase() },
  });
  validateCouponEligibility(coupon, cart.subtotal);

  await Cart.update({ couponId: coupon.id }, { where: { id: cart.id } });
  return getFormattedCart(userId);
}

async function removeCoupon(userId) {
  const cart = await getOrCreateCart(userId);
  cart.couponId = null;
  await cart.save();
  return getFormattedCart(userId);
}

module.exports = {
  getFormattedCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart,
  applyCoupon,
  removeCoupon,
  validateCouponEligibility,
  calculateCouponDiscount,
  calculateTotals,
};
