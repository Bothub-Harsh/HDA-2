const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { sequelize, User, Cart, Wishlist } = require('../models');
const { getFileUrl } = require('./storageService');
const { sendVerificationEmail, sendPasswordResetEmail } = require('./emailService');
const {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} = require('../utils/errors');

const BCRYPT_SALT_ROUNDS = 12;

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function generateTokenPair() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return { rawToken, tokenHash: hashToken(rawToken) };
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie(env.jwt.cookieName, token, {
    httpOnly: true,
    secure: env.jwt.cookieSecure,
    sameSite: env.jwt.cookieSameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(env.jwt.cookieName, {
    httpOnly: true,
    secure: env.jwt.cookieSecure,
    sameSite: env.jwt.cookieSameSite,
    path: '/',
  });
}

async function formatUserResponse(user) {
  const avatarUrl = user.avatarKey ? await getFileUrl(user.avatarKey) : null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    avatarKey: user.avatarKey,
    avatarUrl,
    isEmailVerified: user.isEmailVerified,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

async function register({ name, email, password, phone }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ where: { email: normalizedEmail } });
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  const { rawToken, tokenHash } = generateTokenPair();
  const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = await sequelize.transaction(async (t) => {
    const created = await User.create(
      {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        phone: phone || null,
        role: 'customer',
        isEmailVerified: false,
        emailVerificationToken: tokenHash,
        emailVerificationExpires: verificationExpires,
      },
      { transaction: t }
    );

    await Cart.create({ userId: created.id }, { transaction: t });
    await Wishlist.create({ userId: created.id }, { transaction: t });

    return created;
  });

  await sendVerificationEmail(user, rawToken);

  const accessToken = signAccessToken(user);
  const userDto = await formatUserResponse(user);

  return {
    user: userDto,
    accessToken,
    // Helpful for local development/testing when SMTP is disabled
    ...(env.isProd ? {} : { devVerificationToken: rawToken }),
  };
}

async function login({ email, password, expectedRole = null }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.scope('withSecrets').findOne({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!user.isActive) {
    throw new ForbiddenError('Your account has been suspended. Please contact support.');
  }

  if (expectedRole && user.role !== expectedRole) {
    throw new ForbiddenError('Access denied for this portal');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  const userDto = await formatUserResponse(user);

  return { user: userDto, accessToken };
}

async function logout(userId) {
  await User.increment('tokenVersion', { by: 1, where: { id: userId } });
}

async function verifyEmail(rawToken) {
  if (!rawToken) {
    throw new BadRequestError('Verification token is required');
  }

  const tokenHash = hashToken(rawToken);
  const user = await User.scope('withSecrets').findOne({
    where: { emailVerificationToken: tokenHash },
  });

  if (
    !user ||
    !user.emailVerificationExpires ||
    user.emailVerificationExpires.getTime() < Date.now()
  ) {
    throw new BadRequestError('Verification link is invalid or has expired');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = null;
  user.emailVerificationExpires = null;
  await user.save();

  return formatUserResponse(user);
}

async function resendVerification(userId) {
  const user = await User.scope('withSecrets').findByPk(userId);
  if (!user) {
    throw new NotFoundError('User not found');
  }
  if (user.isEmailVerified) {
    throw new BadRequestError('Email is already verified');
  }

  const { rawToken, tokenHash } = generateTokenPair();
  user.emailVerificationToken = tokenHash;
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  await sendVerificationEmail(user, rawToken);
  return env.isProd ? {} : { devVerificationToken: rawToken };
}

async function forgotPassword(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.scope('withSecrets').findOne({
    where: { email: normalizedEmail },
  });

  // Always succeed with generic response to prevent account enumeration
  if (!user) {
    return {};
  }

  const { rawToken, tokenHash } = generateTokenPair();
  user.passwordResetToken = tokenHash;
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  await sendPasswordResetEmail(user, rawToken);
  return env.isProd ? {} : { devResetToken: rawToken };
}

async function resetPassword({ token, newPassword }) {
  const tokenHash = hashToken(token);
  const user = await User.scope('withSecrets').findOne({
    where: { passwordResetToken: tokenHash },
  });

  if (
    !user ||
    !user.passwordResetExpires ||
    user.passwordResetExpires.getTime() < Date.now()
  ) {
    throw new BadRequestError('Password reset token is invalid or has expired');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  user.tokenVersion += 1;
  await user.save();

  return { reset: true };
}

module.exports = {
  register,
  login,
  logout,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  formatUserResponse,
  setAuthCookie,
  clearAuthCookie,
  signAccessToken,
};
