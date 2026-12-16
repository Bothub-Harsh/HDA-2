const authService = require('../services/authService');
const { sendSuccess } = require('../utils/errors');

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    authService.setAuthCookie(res, result.accessToken);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Account created successfully. Please check your email to verify your account.',
      data: {
        user: result.user,
        ...(result.devVerificationToken ? { devVerificationToken: result.devVerificationToken } : {}),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    authService.setAuthCookie(res, result.accessToken);
    return sendSuccess(res, {
      message: 'Signed in successfully',
      data: { user: result.user },
    });
  } catch (err) {
    return next(err);
  }
}

async function adminLogin(req, res, next) {
  try {
    const result = await authService.login({ ...req.body, expectedRole: 'admin' });
    authService.setAuthCookie(res, result.accessToken);
    return sendSuccess(res, {
      message: 'Admin signed in successfully',
      data: { user: result.user },
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    if (req.user) {
      await authService.logout(req.user.id);
    }
    authService.clearAuthCookie(res);
    return sendSuccess(res, { message: 'Signed out successfully' });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const userDto = await authService.formatUserResponse(req.user);
    return sendSuccess(res, { data: { user: userDto } });
  } catch (err) {
    return next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const token = req.body.token || req.query.token;
    const user = await authService.verifyEmail(token);
    return sendSuccess(res, {
      message: 'Email verified successfully',
      data: { user },
    });
  } catch (err) {
    return next(err);
  }
}

async function resendVerification(req, res, next) {
  try {
    const meta = await authService.resendVerification(req.user.id);
    return sendSuccess(res, {
      message: 'Verification email dispatched',
      data: meta,
    });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const meta = await authService.forgotPassword(req.body.email);
    return sendSuccess(res, {
      message: 'If an account matches that email, password reset instructions have been sent.',
      data: meta,
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body);
    authService.clearAuthCookie(res);
    return sendSuccess(res, {
      message: 'Password has been reset successfully. You may now sign in.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  adminLogin,
  logout,
  me,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
};
