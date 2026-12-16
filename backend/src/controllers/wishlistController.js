const {
  Wishlist,
  WishlistItem,
  Product,
  ProductImage,
  Inventory,
  Category,
} = require('../models');
const { serializeProduct } = require('../services/productService');
const { findOrCreateRecord } = require('../utils/dbHelpers');
const { NotFoundError, sendSuccess } = require('../utils/errors');

async function getWishlist(req, res, next) {
  try {
    const [wishlist] = await findOrCreateRecord(
      Wishlist,
      { userId: req.user.id },
      { userId: req.user.id }
    );

    const items = await WishlistItem.findAll({
      where: { wishlistId: wishlist.id },
      include: [
        {
          model: Product,
          as: 'product',
          where: { isActive: true },
          include: [
            { model: Category, as: 'category' },
            { model: ProductImage, as: 'images' },
            { model: Inventory, as: 'inventory' },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    const products = await Promise.all(
      items.filter((i) => i.product).map((i) => serializeProduct(i.product))
    );

    return sendSuccess(res, { data: { items: products } });
  } catch (err) {
    return next(err);
  }
}

async function addToWishlist(req, res, next) {
  try {
    const { productId } = req.body;
    const product = await Product.findOne({ where: { id: productId, isActive: true } });
    if (!product) throw new NotFoundError('Product not found');

    const [wishlist] = await findOrCreateRecord(
      Wishlist,
      { userId: req.user.id },
      { userId: req.user.id }
    );

    await findOrCreateRecord(
      WishlistItem,
      { wishlistId: wishlist.id, productId },
      { wishlistId: wishlist.id, productId }
    );

    return sendSuccess(res, { statusCode: 201, message: 'Saved to wishlist' });
  } catch (err) {
    return next(err);
  }
}

async function removeFromWishlist(req, res, next) {
  try {
    const [wishlist] = await findOrCreateRecord(
      Wishlist,
      { userId: req.user.id },
      { userId: req.user.id }
    );
    await WishlistItem.destroy({
      where: { wishlistId: wishlist.id, productId: req.params.productId },
    });
    return sendSuccess(res, { message: 'Removed from wishlist' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
