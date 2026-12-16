const multer = require('multer');
const env = require('../config/env');
const logger = require('../utils/logger');
const { AppError, NotFoundError } = require('../utils/errors');

function notFoundHandler(req, res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let details = err.details || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File exceeds maximum allowed size of ${Math.round(env.storage.maxFileSizeBytes / (1024 * 1024))}MB`
        : err.message;
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const field = err.errors?.[0]?.path || 'field';
    message = `A record with this ${field} already exists`;
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 422;
    code = 'DATABASE_VALIDATION_ERROR';
    details = err.errors.map((e) => ({ field: e.path, message: e.message }));
    message = details[0]?.message || 'Validation failed';
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    code = 'INVALID_REFERENCE';
    message = 'Referenced resource does not exist or cannot be removed while in use';
  } else if (!(err instanceof AppError) && env.isProd) {
    message = 'Internal server error';
    details = null;
  }

  if (statusCode >= 500) {
    logger.error('Unhandled request error', {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode,
      error: err.message,
      stack: env.isProd ? undefined : err.stack,
    });
  } else {
    logger.warn('Operational request error', {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode,
      code,
      message,
    });
  }

  const response = {
    success: false,
    code,
    message,
  };
  if (details) response.details = details;
  if (!env.isProd && statusCode >= 500) response.stack = err.stack;

  return res.status(statusCode).json(response);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
