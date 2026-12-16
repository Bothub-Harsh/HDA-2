const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} = require('@aws-sdk/client-s3');
const s3Presigner = require('@aws-sdk/s3-request-presigner');
const env = require('../config/env');
const logger = require('../utils/logger');
const { BadRequestError } = require('../utils/errors');

const ALLOWED_MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

let s3ClientInstance = null;

function getS3Client() {
  if (s3ClientInstance) return s3ClientInstance;

  const clientConfig = {
    region: env.storage.awsRegion,
  };

  // In production on EC2, omit static keys so AWS SDK automatically uses the EC2 IAM Instance Role
  if (env.storage.awsAccessKeyId && env.storage.awsSecretAccessKey) {
    clientConfig.credentials = {
      accessKeyId: env.storage.awsAccessKeyId,
      secretAccessKey: env.storage.awsSecretAccessKey,
    };
  }

  s3ClientInstance = new S3Client(clientConfig);
  return s3ClientInstance;
}

function sanitizeFolder(folder = 'uploads') {
  return String(folder).replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase() || 'uploads';
}

function validateFileBuffer(file) {
  if (!file || !file.buffer) {
    throw new BadRequestError('No valid file buffer provided');
  }

  const ext = ALLOWED_MIME_TO_EXT[file.mimetype];
  if (!ext) {
    throw new BadRequestError(
      'Unsupported file type. Only JPEG, PNG, and WebP images are allowed.'
    );
  }

  if (file.size > env.storage.maxFileSizeBytes) {
    throw new BadRequestError(
      `File exceeds maximum size limit of ${Math.round(env.storage.maxFileSizeBytes / (1024 * 1024))}MB.`
    );
  }

  // Basic magic byte verification to prevent spoofed Content-Type uploads
  const buf = file.buffer;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp =
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    throw new BadRequestError('File content does not match a valid JPEG, PNG, or WebP image.');
  }

  return ext;
}

async function uploadFile(file, folder = 'products') {
  const ext = validateFileBuffer(file);
  const safeFolder = sanitizeFolder(folder);
  const uniqueName = `${crypto.randomUUID()}.${ext}`;
  const key = `${safeFolder}/${uniqueName}`;

  if (env.storage.driver === 's3') {
    if (!env.storage.s3Bucket) {
      throw new Error('AWS_S3_BUCKET must be configured when STORAGE_DRIVER=s3');
    }

    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: env.storage.s3Bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        ServerSideEncryption: 'AES256',
        CacheControl: 'private, max-age=31536000',
      })
    );
  } else {
    const destPath = resolveSafeLocalPath(key);
    await fs.mkdir(path.dirname(destPath), { recursive: true });
    await fs.writeFile(destPath, file.buffer);
  }

  const url = await getFileUrl(key);
  return {
    key,
    url,
    mimeType: file.mimetype,
    size: file.size,
  };
}

async function deleteFile(key) {
  if (!key) return;
  // Preserve built-in seed files on local disk during demo/test cleanups unless user-uploaded
  if (env.storage.driver === 's3') {
    if (!env.storage.s3Bucket) return;
    try {
      const client = getS3Client();
      await client.send(
        new DeleteObjectCommand({
          Bucket: env.storage.s3Bucket,
          Key: key,
        })
      );
    } catch (err) {
      logger.warn('Failed to delete S3 object', { key, error: err.message });
    }
  } else {
    if (key.startsWith('seed/')) return;
    try {
      const localFile = resolveSafeLocalPath(key);
      await fs.unlink(localFile);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        logger.warn('Failed to delete local file', { key, error: err.message });
      }
    }
  }
}

async function getFileUrl(key) {
  if (!key) return null;
  if (key.startsWith('http://') || key.startsWith('https://')) {
    return key;
  }

  if (env.storage.driver === 's3') {
    if (!env.storage.s3Bucket) return null;
    const client = getS3Client();
    const command = new GetObjectCommand({
      Bucket: env.storage.s3Bucket,
      Key: key,
    });
    return s3Presigner.getSignedUrl(client, command, { expiresIn: env.storage.presignedExpires });
  }

  // Local storage adapter URL served by backend express route
  return `/api/uploads/local/${key}`;
}

function resolveSafeLocalPath(key) {
  const normalized = String(key).replace(/\\/g, '/').replace(/^\/+/, '');
  const baseDir = path.resolve(env.storage.localPath);
  const resolved = path.resolve(baseDir, normalized);
  if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
    throw new BadRequestError('Invalid storage object key');
  }
  return resolved;
}

module.exports = {
  uploadFile,
  deleteFile,
  getFileUrl,
  resolveSafeLocalPath,
  validateFileBuffer,
};
