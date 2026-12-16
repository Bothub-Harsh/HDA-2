const fs = require('fs');
const storageService = require('../services/storageService');
const { BadRequestError, NotFoundError, sendSuccess } = require('../utils/errors');

async function uploadProductImages(req, res, next) {
  try {
    if (!req.files || req.files.length === 0) {
      throw new BadRequestError('Please select at least one image to upload');
    }
    const uploaded = await Promise.all(
      req.files.map((file) => storageService.uploadFile(file, 'products'))
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: `${uploaded.length} image(s) uploaded`,
      data: { files: uploaded },
    });
  } catch (err) {
    return next(err);
  }
}

async function uploadCategoryImage(req, res, next) {
  try {
    if (!req.file) {
      throw new BadRequestError('Please select an image to upload');
    }
    const uploaded = await storageService.uploadFile(req.file, 'categories');
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Category image uploaded',
      data: { file: uploaded },
    });
  } catch (err) {
    return next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      throw new BadRequestError('Please select an image to upload');
    }
    const uploaded = await storageService.uploadFile(req.file, 'avatars');
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Avatar uploaded',
      data: { file: uploaded },
    });
  } catch (err) {
    return next(err);
  }
}

async function serveLocalFile(req, res, next) {
  try {
    const key = req.params[0];
    if (!key) throw new NotFoundError('File not found');
    const resolvedPath = storageService.resolveSafeLocalPath(key);
    if (!fs.existsSync(resolvedPath)) {
      throw new NotFoundError('File not found');
    }
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(resolvedPath);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  uploadProductImages,
  uploadCategoryImage,
  uploadAvatar,
  serveLocalFile,
};
