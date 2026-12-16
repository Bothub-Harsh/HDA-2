const bcrypt = require('bcryptjs');
const { sequelize, User, Address } = require('../models');
const authService = require('../services/authService');
const { deleteFile } = require('../services/storageService');
const { BadRequestError, NotFoundError, sendSuccess } = require('../utils/errors');

async function getProfile(req, res, next) {
  try {
    const user = await authService.formatUserResponse(req.user);
    return sendSuccess(res, { data: { user } });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) throw new NotFoundError('User not found');

    if (req.body.name !== undefined) user.name = req.body.name.trim();
    if (req.body.phone !== undefined) user.phone = req.body.phone || null;
    if (req.body.avatarKey !== undefined) {
      if (user.avatarKey && user.avatarKey !== req.body.avatarKey) {
        await deleteFile(user.avatarKey);
      }
      user.avatarKey = req.body.avatarKey;
    }

    await user.save();
    const formatted = await authService.formatUserResponse(user);
    return sendSuccess(res, {
      message: 'Profile updated successfully',
      data: { user: formatted },
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const user = await User.scope('withSecrets').findByPk(req.user.id);
    if (!user) throw new NotFoundError('User not found');

    const matches = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestError('Current password is incorrect');
    }

    user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    user.tokenVersion += 1;
    await user.save();

    // Refresh cookie with incremented tokenVersion so current session stays valid
    const newToken = authService.signAccessToken(user);
    authService.setAuthCookie(res, newToken);

    return sendSuccess(res, { message: 'Password updated successfully' });
  } catch (err) {
    return next(err);
  }
}

async function listAddresses(req, res, next) {
  try {
    const addresses = await Address.findAll({
      where: { userId: req.user.id },
      order: [
        ['isDefault', 'DESC'],
        ['createdAt', 'DESC'],
      ],
    });
    return sendSuccess(res, { data: { addresses } });
  } catch (err) {
    return next(err);
  }
}

async function createAddress(req, res, next) {
  try {
    const address = await sequelize.transaction(async (t) => {
      const existingCount = await Address.count({
        where: { userId: req.user.id },
        transaction: t,
      });
      const makeDefault = existingCount === 0 || Boolean(req.body.isDefault);

      if (makeDefault) {
        await Address.update(
          { isDefault: false },
          { where: { userId: req.user.id }, transaction: t }
        );
      }

      return Address.create(
        {
          ...req.body,
          userId: req.user.id,
          isDefault: makeDefault,
        },
        { transaction: t }
      );
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Address saved',
      data: { address },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateAddress(req, res, next) {
  try {
    const address = await Address.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!address) throw new NotFoundError('Address not found');

    await sequelize.transaction(async (t) => {
      if (req.body.isDefault) {
        await Address.update(
          { isDefault: false },
          { where: { userId: req.user.id }, transaction: t }
        );
      }
      await address.update(req.body, { transaction: t });
    });

    return sendSuccess(res, {
      message: 'Address updated',
      data: { address },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteAddress(req, res, next) {
  try {
    const deleted = await Address.destroy({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!deleted) throw new NotFoundError('Address not found');
    return sendSuccess(res, { message: 'Address removed' });
  } catch (err) {
    return next(err);
  }
}

async function setDefaultAddress(req, res, next) {
  try {
    const address = await Address.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!address) throw new NotFoundError('Address not found');

    await sequelize.transaction(async (t) => {
      await Address.update(
        { isDefault: false },
        { where: { userId: req.user.id }, transaction: t }
      );
      await address.update({ isDefault: true }, { transaction: t });
    });

    return sendSuccess(res, { message: 'Default address updated', data: { address } });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
