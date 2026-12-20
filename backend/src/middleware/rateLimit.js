const db = require('../db');
const { errorResponse } = require('../utils/response');

// In-memory token-bucket sliding window with DB/Redis persistence capability
const windowMap = new Map();

function rateLimitMiddleware(limitRpm = 120) {
  return async (req, res, next) => {
    const key = req.apiKey?.id || req.user?.id || req.ip;
    const now = Date.now();
    const windowStart = now - 60000;

    let timestamps = windowMap.get(key) || [];
    timestamps = timestamps.filter(t => t > windowStart);

    const limit = req.apiKey?.rate_limit_rpm || limitRpm;
    const remaining = Math.max(0, limit - timestamps.length);
    const resetSec = Math.ceil((60000 - (now - (timestamps[0] || now))) / 1000);

    res.setHeader('X-RateLimit-Limit', limit);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', resetSec);

    if (timestamps.length >= limit) {
      res.setHeader('Retry-After', resetSec);
      return errorResponse(res, 'RATE_LIMIT_EXCEEDED', `Rate limit of ${limit} requests per minute exceeded. Try again in ${resetSec}s.`, 429, {
        limit,
        retry_after_seconds: resetSec
      });
    }

    timestamps.push(now);
    windowMap.set(key, timestamps);

    // Housekeep map size
    if (windowMap.size > 10000) {
      for (const [k, v] of windowMap.entries()) {
        if (v.length === 0 || v[v.length - 1] < windowStart) windowMap.delete(k);
      }
    }

    next();
  };
}

module.exports = rateLimitMiddleware;
