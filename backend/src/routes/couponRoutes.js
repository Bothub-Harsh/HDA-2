const express = require('express');
const couponController = require('../controllers/couponController');
const validate = require('../middleware/validateMiddleware');
const { couponValidateSchema } = require('../validators/schemas');

const router = express.Router();

router.post('/validate', validate(couponValidateSchema), couponController.validateCoupon);

module.exports = router;
