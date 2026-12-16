const express = require('express');
const uploadController = require('../controllers/uploadController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const {
  uploadSingleImage,
  uploadMultipleImages,
} = require('../middleware/uploadMiddleware');

const router = express.Router();

// Local storage adapter static serving route (disabled when using S3 in production)
router.get('/local/*', uploadController.serveLocalFile);

router.post(
  '/product-images',
  requireAuth,
  requireAdmin,
  uploadMultipleImages,
  uploadController.uploadProductImages
);

router.post(
  '/category-image',
  requireAuth,
  requireAdmin,
  uploadSingleImage,
  uploadController.uploadCategoryImage
);

router.post('/avatar', requireAuth, uploadSingleImage, uploadController.uploadAvatar);

module.exports = router;
