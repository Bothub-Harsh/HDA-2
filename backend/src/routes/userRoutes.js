const express = require('express');
const userController = require('../controllers/userController');
const { requireAuth } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  updateProfileSchema,
  changePasswordSchema,
  addressSchema,
  uuidSchema,
} = require('../validators/schemas');
const { z } = require('zod');

const router = express.Router();

router.use(requireAuth);

router.get('/profile', userController.getProfile);
router.put('/profile', validate(updateProfileSchema), userController.updateProfile);
router.put('/change-password', validate(changePasswordSchema), userController.changePassword);

router.get('/addresses', userController.listAddresses);
router.post('/addresses', validate(addressSchema), userController.createAddress);
router.put(
  '/addresses/:id',
  validate({ params: z.object({ id: uuidSchema }), body: addressSchema.body.partial() }),
  userController.updateAddress
);
router.delete(
  '/addresses/:id',
  validate({ params: z.object({ id: uuidSchema }) }),
  userController.deleteAddress
);
router.patch(
  '/addresses/:id/default',
  validate({ params: z.object({ id: uuidSchema }) }),
  userController.setDefaultAddress
);

module.exports = router;
