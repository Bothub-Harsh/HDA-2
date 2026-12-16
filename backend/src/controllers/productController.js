const productService = require('../services/productService');
const { sendPaginated, sendSuccess } = require('../utils/errors');

async function listProducts(req, res, next) {
  try {
    const result = await productService.listProducts(req.query);
    return sendPaginated(res, result);
  } catch (err) {
    return next(err);
  }
}

async function getProduct(req, res, next) {
  try {
    const product = await productService.getProductBySlugOrId(
      req.params.slugOrId,
      req.user?.id || null
    );
    return sendSuccess(res, { data: { product } });
  } catch (err) {
    return next(err);
  }
}

async function getRelatedProducts(req, res, next) {
  try {
    const products = await productService.getRelatedProducts(req.params.slugOrId);
    return sendSuccess(res, { data: { products } });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listProducts,
  getProduct,
  getRelatedProducts,
};
