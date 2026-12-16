const express = require('express');
const newsletterController = require('../controllers/newsletterController');
const validate = require('../middleware/validateMiddleware');
const { newsletterSchema } = require('../validators/schemas');

const router = express.Router();

router.post('/subscribe', validate(newsletterSchema), newsletterController.subscribe);

module.exports = router;
