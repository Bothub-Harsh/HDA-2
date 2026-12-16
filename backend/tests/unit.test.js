import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const storageService = require('../src/services/storageService');
const paymentService = require('../src/services/paymentService');
const cartService = require('../src/services/cartService');

describe('Backend Unit Tests', () => {
  describe('Storage Service Validation & Path Security', () => {
    it('accepts valid PNG buffer magic bytes', () => {
      const pngBuffer = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      ]);
      const ext = storageService.validateFileBuffer({
        mimetype: 'image/png',
        size: pngBuffer.length,
        buffer: pngBuffer,
      });
      expect(ext).toBe('png');
    });

    it('rejects spoofed executable/text content masquerading as image/png', () => {
      const fakeBuffer = Buffer.from('<script>alert(1)</script>');
      expect(() =>
        storageService.validateFileBuffer({
          mimetype: 'image/png',
          size: fakeBuffer.length,
          buffer: fakeBuffer,
        })
      ).toThrow(/valid JPEG, PNG, or WebP/i);
    });

    it('rejects unsupported MIME types', () => {
      const buf = Buffer.from('hello');
      expect(() =>
        storageService.validateFileBuffer({
          mimetype: 'application/javascript',
          size: buf.length,
          buffer: buf,
        })
      ).toThrow(/Unsupported file type/i);
    });

    it('prevents directory traversal in local storage path resolution', () => {
      expect(() => storageService.resolveSafeLocalPath('../../Windows/win.ini')).toThrow(
        /Invalid storage object key/i
      );
    });

    it('uploads, generates presigned URL, and deletes objects when STORAGE_DRIVER=s3', async () => {
      const env = require('../src/config/env');
      const s3Sdk = require('@aws-sdk/client-s3');
      const presigner = require('@aws-sdk/s3-request-presigner');

      const origDriver = env.storage.driver;
      const origBucket = env.storage.s3Bucket;
      const origSend = s3Sdk.S3Client.prototype.send;
      const origGetSignedUrl = presigner.getSignedUrl;

      try {
        env.storage.driver = 's3';
        env.storage.s3Bucket = 'test-kova-private-bucket';

        const sentCommands = [];
        s3Sdk.S3Client.prototype.send = async (cmd) => {
          sentCommands.push(cmd.constructor.name);
          return {};
        };
        presigner.getSignedUrl = async (_client, cmd) =>
          `https://test-kova-private-bucket.s3.ap-south-1.amazonaws.com/${cmd.input.Key}?X-Amz-Signature=mock`;

        const pngBuffer = Buffer.from([
          0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
        ]);
        const uploaded = await storageService.uploadFile(
          { mimetype: 'image/png', size: pngBuffer.length, buffer: pngBuffer },
          'products'
        );
        expect(uploaded.key).toMatch(/^products\/.*\.png$/);
        expect(uploaded.url).toContain('amazonaws.com');
        expect(sentCommands).toContain('PutObjectCommand');

        await storageService.deleteFile(uploaded.key);
        expect(sentCommands).toContain('DeleteObjectCommand');
      } finally {
        env.storage.driver = origDriver;
        env.storage.s3Bucket = origBucket;
        s3Sdk.S3Client.prototype.send = origSend;
        presigner.getSignedUrl = origGetSignedUrl;
      }
    });
  });

  describe('Razorpay Cryptographic Signature Verification', () => {
    it('verifies valid HMAC-SHA256 payment signatures', () => {
      const orderId = 'order_test_12345';
      const paymentId = 'pay_test_67890';
      const sig = paymentService.generateHmacSignature(orderId, paymentId);
      expect(paymentService.verifyHmacSignature(orderId, paymentId, sig)).toBe(true);
    });

    it('rejects forged or tampered payment signatures', () => {
      const orderId = 'order_test_12345';
      const paymentId = 'pay_test_67890';
      const sig = paymentService.generateHmacSignature(orderId, paymentId);
      const tampered = sig.slice(0, -2) + 'ff';
      expect(paymentService.verifyHmacSignature(orderId, paymentId, tampered)).toBe(false);
      expect(paymentService.verifyHmacSignature(orderId, 'pay_other', sig)).toBe(false);
    });
  });

  describe('Cart Pricing, Shipping & Coupon Totals', () => {
    it('calculates free shipping above ₹2,999 and 12% GST accurately', () => {
      const summary = cartService.calculateTotals([{ lineTotal: 5000 }], null);
      expect(summary.subtotal).toBe(5000);
      expect(summary.shippingAmount).toBe(0);
      expect(summary.taxAmount).toBe(600);
      expect(summary.totalAmount).toBe(5600);
    });

    it('applies standard ₹149 shipping below threshold and respects percentage coupon cap', () => {
      const coupon = {
        id: 'c1',
        code: 'CAP10',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 1000,
        maxDiscountAmount: 150,
        isActive: true,
        usageLimit: null,
        usedCount: 0,
      };
      const summary = cartService.calculateTotals([{ lineTotal: 2000 }], coupon);
      expect(summary.discountAmount).toBe(150);
      expect(summary.shippingAmount).toBe(149);
      expect(summary.taxAmount).toBe(Math.round(1850 * 0.12));
    });
  });
});
