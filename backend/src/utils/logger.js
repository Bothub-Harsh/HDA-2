const env = require('../config/env');

function formatLog(level, message, meta = {}) {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    service: `${env.appName.toLowerCase()}-api`,
    env: env.nodeEnv,
    message,
    ...meta,
  };

  if (env.isProd) {
    return JSON.stringify(payload);
  }

  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `[${payload.timestamp}] ${level.toUpperCase()}: ${message}${metaStr}`;
}

const logger = {
  info(message, meta) {
    if (!env.isTest) {
      console.log(formatLog('info', message, meta));
    }
  },
  warn(message, meta) {
    if (!env.isTest) {
      console.warn(formatLog('warn', message, meta));
    }
  },
  error(message, meta) {
    console.error(formatLog('error', message, meta));
  },
  debug(message, meta) {
    if (!env.isProd && !env.isTest) {
      console.debug(formatLog('debug', message, meta));
    }
  },
};

module.exports = logger;
