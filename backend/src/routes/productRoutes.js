const express = require('express');
const productController = require('../controllers/productController');
const { optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', productController.listProducts);
router.get('/:slugOrId/related', productController.getRelatedProducts);
router.get('/:slugOrId', optionalAuth, productController.getProduct);

module.exports = router;
