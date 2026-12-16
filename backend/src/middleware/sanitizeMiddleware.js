const SENSITIVE_KEYS = new Set([
  'password',
  'newPassword',
  'currentPassword',
  'razorpay_signature',
  'token',
]);

function stripDangerousScripts(value) {
  if (typeof value === 'string') {
    return value
      .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=\s*(['"]).*?\1/gi, '');
  }
  if (Array.isArray(value)) {
    return value.map(stripDangerousScripts);
  }
  if (value && typeof value === 'object') {
    const cleaned = {};
    for (const [k, v] of Object.entries(value)) {
      cleaned[k] = SENSITIVE_KEYS.has(k) ? v : stripDangerousScripts(v);
    }
    return cleaned;
  }
  return value;
}

function sanitizeInput(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousScripts(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripDangerousScripts(req.query);
  }
  return next();
}

module.exports = sanitizeInput;
