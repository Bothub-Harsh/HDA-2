const nodemailer = require('nodemailer');
const env = require('../config/env');
const logger = require('../utils/logger');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.email.host && env.email.user) {
    transporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.port === 465,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }
  return transporter;
}

async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();
  if (!mailer) {
    logger.info('Email preview (SMTP not configured)', { to, subject, preview: text });
    return { delivered: false, previewLogged: true };
  }

  const info = await mailer.sendMail({
    from: env.email.from,
    to,
    subject,
    text,
    html,
  });

  logger.info('Email sent', { to, subject, messageId: info.messageId });
  return { delivered: true, messageId: info.messageId };
}

async function sendVerificationEmail(user, rawToken) {
  const verifyUrl = `${env.clientUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
  return sendEmail({
    to: user.email,
    subject: `${env.appName} — Verify your email address`,
    text: `Welcome to ${env.appName}, ${user.name}! Verify your email here: ${verifyUrl}`,
    html: `<p>Welcome to <strong>${env.appName}</strong>, ${user.name}!</p><p>Please verify your email address by visiting <a href="${verifyUrl}">${verifyUrl}</a>. This link expires in 24 hours.</p>`,
  });
}

async function sendPasswordResetEmail(user, rawToken) {
  const resetUrl = `${env.clientUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
  return sendEmail({
    to: user.email,
    subject: `${env.appName} — Password Reset Request`,
    text: `Reset your ${env.appName} password here (valid for 1 hour): ${resetUrl}`,
    html: `<p>You requested a password reset for your <strong>${env.appName}</strong> account.</p><p>Click <a href="${resetUrl}">here to reset your password</a>. This link expires in 1 hour.</p>`,
  });
}

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
};
