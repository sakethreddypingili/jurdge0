const jwt = require('jsonwebtoken');
const db = require('../db');
const { hashSecret } = require('../utils/crypto');
const { errorResponse } = require('../utils/response');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-judge0-prod-2026';

function requireAuth(requiredScope = null) {
  return async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const apiKeyHeader = req.headers['x-api-key'];

    let rawToken = null;
    let isApiKey = false;

    if (apiKeyHeader) {
      rawToken = apiKeyHeader.trim();
      isApiKey = true;
    } else if (authHeader && authHeader.startsWith('Bearer ')) {
      rawToken = authHeader.substring(7).trim();
      if (rawToken.startsWith('jc_live_') || rawToken.startsWith('jc_test_') || rawToken.startsWith('sk_live_')) {
        isApiKey = true;
      }
    }

    if (!rawToken) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication credentials missing. Provide a Bearer token or API key.', 401);
    }

    // 1. Authenticate via API Key
    if (isApiKey) {
      try {
        const keyHash = hashSecret(rawToken);
        const keyRes = await db.query(
          `SELECT k.id as api_key_id, k.name as key_name, k.environment, k.scopes, k.revoked_at, k.expires_at,
                  u.id as user_id, u.email, u.name as user_name, u.role
           FROM api_keys k
           JOIN users u ON u.id = k.user_id
           WHERE k.key_hash = $1`,
          [keyHash]
        );

        if (keyRes.rows.length === 0) {
          return errorResponse(res, 'INVALID_API_KEY', 'The provided API key is invalid.', 401);
        }

        const key = keyRes.rows[0];

        if (key.revoked_at) {
          return errorResponse(res, 'API_KEY_REVOKED', 'This API key has been revoked.', 401);
        }

        if (key.expires_at && new Date(key.expires_at) < new Date()) {
          return errorResponse(res, 'API_KEY_EXPIRED', 'This API key has expired.', 401);
        }

        // Validate Granular Scopes
        if (requiredScope && (!key.scopes || !key.scopes.includes(requiredScope))) {
          return errorResponse(res, 'FORBIDDEN', `API Key lacks required scope: '${requiredScope}'. Granted scopes: [${key.scopes.join(', ')}]`, 403);
        }

        req.user = {
          id: key.user_id,
          email: key.email,
          name: key.user_name,
          role: key.role
        };
        req.apiKey = {
          id: key.api_key_id,
          name: key.key_name,
          environment: key.environment,
          scopes: key.scopes
        };

        // Update last_used_at asynchronously
        db.query('UPDATE api_keys SET last_used_at = NOW() WHERE id = $1', [key.api_key_id]).catch(console.error);

        return next();
      } catch (err) {
        console.error('[Auth] API Key error:', err);
        return errorResponse(res, 'AUTH_ERROR', 'Failed to authenticate API key.', 500);
      }
    }

    // 2. Authenticate via User JWT
    try {
      const decoded = jwt.verify(rawToken, JWT_SECRET);
      const userRes = await db.query(
        'SELECT id, email, name, role FROM users WHERE id = $1',
        [decoded.id]
      );

      if (userRes.rows.length === 0) {
        return errorResponse(res, 'USER_NOT_FOUND', 'User session is no longer active.', 401);
      }

      req.user = userRes.rows[0];
      req.apiKey = null;
      return next();
    } catch (err) {
      return errorResponse(res, 'INVALID_TOKEN', 'Session token is invalid or has expired.', 401);
    }
  };
}

module.exports = {
  requireAuth,
  JWT_SECRET
};
