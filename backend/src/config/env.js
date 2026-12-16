const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('replace-with'))) {
  throw new Error('FATAL: JWT_SECRET must be securely configured in production.');
}

const config = {
  nodeEnv,
  isProd,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT || 5050),
  appName: process.env.APP_NAME || 'KOVA',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  currency: process.env.CURRENCY || 'INR',

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 5432),
    name: process.env.DB_NAME || 'kova_ecommerce',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    ssl: process.env.DB_SSL === 'true',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'kova-dev-only-jwt-secret-change-before-prod',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    cookieName: process.env.COOKIE_NAME || 'kova_token',
    cookieSecure: process.env.COOKIE_SECURE === 'true' || isProd,
    cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',
  },

  storage: {
    driver: (process.env.STORAGE_DRIVER || 'local').toLowerCase(),
    localPath: path.resolve(__dirname, '../../', process.env.LOCAL_STORAGE_PATH || './storage'),
    awsRegion: process.env.AWS_REGION || 'ap-south-1',
    s3Bucket: process.env.AWS_S3_BUCKET || '',
    awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    presignedExpires: Number(process.env.S3_PRESIGNED_URL_EXPIRES || 900),
    maxFileSizeBytes: Number(process.env.MAX_UPLOAD_FILE_SIZE_MB || 5) * 1024 * 1024,
  },

  razorpay: {
    mode: (process.env.RAZORPAY_MODE || 'simulate').toLowerCase(),
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_local_simulate',
    keySecret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_local_secret_change_me',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_webhook_local_secret',
  },

  email: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'no-reply@kova-store.example',
  },
};

module.exports = config;
