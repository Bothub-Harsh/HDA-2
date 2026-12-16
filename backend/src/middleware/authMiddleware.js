const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

function extractToken(req) {
  if (req.cookies && req.cookies[env.jwt.cookieName]) {
    return req.cookies[env.jwt.cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function resolveAuthenticatedUser(token) {
  if (!token) return null;

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch {
    throw new UnauthorizedError('Invalid or expired authentication token');
  }

  const user = await User.findByPk(payload.sub);
  if (!user) {
    throw new UnauthorizedError('User account no longer exists');
  }
  if (!user.isActive) {
    throw new ForbiddenError('Account has been deactivated');
  }
  if (user.tokenVersion !== payload.tokenVersion) {
    throw new UnauthorizedError('Session has expired. Please sign in again.');
  }

  return user;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new UnauthorizedError('Authentication required');
    }
    req.user = await resolveAuthenticatedUser(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (token) {
      req.user = await resolveAuthenticatedUser(token);
    }
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient permissions for this resource'));
    }
    return next();
  };
}

const requireAdmin = requireRole('admin');

module.exports = {
  requireAuth,
  optionalAuth,
  requireRole,
  requireAdmin,
  extractToken,
};
