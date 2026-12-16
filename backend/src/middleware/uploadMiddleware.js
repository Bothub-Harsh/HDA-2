const multer = require('multer');
const env = require('../config/env');
const { BadRequestError } = require('../utils/errors');

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.storage.maxFileSizeBytes,
    files: 8,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(
        new BadRequestError('Unsupported file format. Allowed formats: JPG, PNG, WebP.')
      );
    }
    return cb(null, true);
  },
});

module.exports = {
  uploadSingleImage: upload.single('image'),
  uploadMultipleImages: upload.array('images', 8),
};
