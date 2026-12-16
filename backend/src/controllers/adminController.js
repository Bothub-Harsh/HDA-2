const adminService = require('../services/adminService');
const { Category } = require('../models');
const { getFileUrl } = require('../services/storageService');
const { sendPaginated, sendSuccess } = require('../utils/errors');

async function getAnalytics(req, res, next) {
  try {
    const analytics = await adminService.getAnalytics();
    return sendSuccess(res, { data: analytics });
  } catch (err) {
    return next(err);
  }
}

async function listProducts(req, res, next) {
  try {
    const result = await adminService.adminListProducts(req.query);
    return sendPaginated(res, result);
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const product = await adminService.createProduct(req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Product created', data: { product } });
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await adminService.updateProduct(req.params.id, req.body);
    return sendSuccess(res, { message: 'Product updated', data: { product } });
  } catch (err) {
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const result = await adminService.deleteProduct(req.params.id);
    return sendSuccess(res, {
      message: result.archived
        ? 'Product archived (referenced by historical orders)'
        : 'Product and images deleted',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteProductImage(req, res, next) {
  try {
    await adminService.deleteProductImage(req.params.id, req.params.imageId);
    return sendSuccess(res, { message: 'Product image deleted' });
  } catch (err) {
    return next(err);
  }
}

async function setPrimaryProductImage(req, res, next) {
  try {
    await adminService.setPrimaryProductImage(req.params.id, req.params.imageId);
    return sendSuccess(res, { message: 'Primary image updated' });
  } catch (err) {
    return next(err);
  }
}

async function listCategories(req, res, next) {
  try {
    const categories = await Category.findAll({
      order: [
        ['sortOrder', 'ASC'],
        ['name', 'ASC'],
      ],
    });
    const data = await Promise.all(
      categories.map(async (c) => ({
        ...c.toJSON(),
        imageUrl: c.imageKey ? await getFileUrl(c.imageKey) : null,
      }))
    );
    return sendSuccess(res, { data: { categories: data } });
  } catch (err) {
    return next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const category = await adminService.createCategory(req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Category created', data: { category } });
  } catch (err) {
    return next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const category = await adminService.updateCategory(req.params.id, req.body);
    return sendSuccess(res, { message: 'Category updated', data: { category } });
  } catch (err) {
    return next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    await adminService.deleteCategory(req.params.id);
    return sendSuccess(res, { message: 'Category deleted' });
  } catch (err) {
    return next(err);
  }
}

async function listInventory(req, res, next) {
  try {
    const inventory = await adminService.listInventory(req.query);
    return sendSuccess(res, { data: { inventory } });
  } catch (err) {
    return next(err);
  }
}

async function updateInventory(req, res, next) {
  try {
    const inventory = await adminService.updateInventory(req.params.productId, req.body);
    return sendSuccess(res, { message: 'Inventory updated', data: { inventory } });
  } catch (err) {
    return next(err);
  }
}

async function listOrders(req, res, next) {
  try {
    const result = await adminService.adminListOrders(req.query);
    return sendPaginated(res, result);
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const order = await adminService.updateOrderStatus(req.params.id, req.body);
    return sendSuccess(res, { message: 'Order status updated', data: { order } });
  } catch (err) {
    return next(err);
  }
}

async function listCustomers(req, res, next) {
  try {
    const result = await adminService.adminListCustomers(req.query);
    return sendPaginated(res, result);
  } catch (err) {
    return next(err);
  }
}

async function getCustomerDetails(req, res, next) {
  try {
    const customer = await adminService.adminGetCustomerDetails(req.params.id);
    return sendSuccess(res, { data: { customer } });
  } catch (err) {
    return next(err);
  }
}

async function toggleCustomerStatus(req, res, next) {
  try {
    const customer = await adminService.toggleCustomerStatus(req.params.id, req.body.isActive);
    return sendSuccess(res, { message: 'Customer status updated', data: { customer } });
  } catch (err) {
    return next(err);
  }
}

async function listCoupons(req, res, next) {
  try {
    const coupons = await adminService.listCoupons();
    return sendSuccess(res, { data: { coupons } });
  } catch (err) {
    return next(err);
  }
}

async function createCoupon(req, res, next) {
  try {
    const coupon = await adminService.createCoupon(req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Coupon created', data: { coupon } });
  } catch (err) {
    return next(err);
  }
}

async function updateCoupon(req, res, next) {
  try {
    const coupon = await adminService.updateCoupon(req.params.id, req.body);
    return sendSuccess(res, { message: 'Coupon updated', data: { coupon } });
  } catch (err) {
    return next(err);
  }
}

async function deleteCoupon(req, res, next) {
  try {
    await adminService.deleteCoupon(req.params.id);
    return sendSuccess(res, { message: 'Coupon deleted' });
  } catch (err) {
    return next(err);
  }
}

async function listReviews(req, res, next) {
  try {
    const result = await adminService.adminListReviews(req.query);
    return sendPaginated(res, result);
  } catch (err) {
    return next(err);
  }
}

async function updateReviewApproval(req, res, next) {
  try {
    const review = await adminService.updateReviewApproval(req.params.id, req.body.isApproved);
    return sendSuccess(res, { message: 'Review visibility updated', data: { review } });
  } catch (err) {
    return next(err);
  }
}

async function deleteReview(req, res, next) {
  try {
    await adminService.adminDeleteReview(req.params.id);
    return sendSuccess(res, { message: 'Review deleted' });
  } catch (err) {
    return next(err);
  }
}

async function listPayments(req, res, next) {
  try {
    const result = await adminService.adminListPayments(req.query);
    return sendPaginated(res, result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAnalytics,
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  deleteProductImage,
  setPrimaryProductImage,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listInventory,
  updateInventory,
  listOrders,
  updateOrderStatus,
  listCustomers,
  getCustomerDetails,
  toggleCustomerStatus,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  listReviews,
  updateReviewApproval,
  deleteReview,
  listPayments,
};
