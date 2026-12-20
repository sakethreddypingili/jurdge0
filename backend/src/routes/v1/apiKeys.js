const express = require('express');
const db = require('../../db');
const idGen = require('../../utils/id');
const { generateApiKey } = require('../../utils/crypto');
const { requireAuth } = require('../../middleware/auth');
const analyticsService = require('../../services/analyticsService');
const { successResponse, errorResponse, listResponse } = require('../../utils/response');

const router = express.Router();

router.use(requireAuth('api_keys:read'));

/**
 * List API Keys
 */
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, name, environment, key_prefix, scopes, rate_limit_rpm, rate_limit_rph,
              created_at, expires_at, last_used_at, revoked_at
       FROM api_keys
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    return listResponse(res, result.rows);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Create New API Key
 */
router.post('/', requireAuth('api_keys:manage'), async (req, res) => {
  try {
    const { name, environment = 'live', scopes, expires_in_days } = req.body;
    if (!name) return errorResponse(res, 'INVALID_INPUT', 'API key name is required.', 400);

    const defaultScopes = ['executions:create', 'executions:read', 'test_suites:create', 'test_suites:read', 'batches:create', 'batches:read', 'requests:read', 'languages:read', 'usage:read'];
    const finalScopes = Array.isArray(scopes) && scopes.length > 0 ? scopes : defaultScopes;

    const { secretKey, prefix, hash } = generateApiKey(environment === 'test' ? 'test' : 'live');
    const keyId = idGen.apiKey();

    let expiresAt = null;
    if (expires_in_days && parseInt(expires_in_days, 10) > 0) {
      expiresAt = new Date(Date.now() + parseInt(expires_in_days, 10) * 86400000).toISOString();
    }

    await db.query(
      `INSERT INTO api_keys (
        id, user_id, name, environment, key_prefix, key_hash, scopes, expires_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [keyId, req.user.id, name.trim(), environment === 'test' ? 'test' : 'live', prefix, hash, finalScopes, expiresAt]
    );

    // Record lifecycle event
    const eventId = idGen.keyEvent();
    await db.query(
      `INSERT INTO api_key_events (id, api_key_id, event_type, ip_address, user_agent, details)
       VALUES ($1, $2, 'created', $3, $4, $5)`,
      [eventId, keyId, req.ip, req.headers['user-agent'] || '', JSON.stringify({ name, environment, scopes: finalScopes })]
    );

    return successResponse(res, {
      id: keyId,
      name: name.trim(),
      environment,
      key_prefix: prefix,
      secret_key: secretKey,
      scopes: finalScopes,
      created_at: new Date().toISOString(),
      expires_at: expiresAt,
      warning: "The secret key is only shown ONCE. Store it securely in your environment variables."
    }, {}, 201);
  } catch (err) {
    console.error('[API Keys] Create Error:', err);
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Key Detail & Analytics
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      `SELECT id, name, environment, key_prefix, scopes, rate_limit_rpm, rate_limit_rph,
              created_at, expires_at, last_used_at, revoked_at
       FROM api_keys
       WHERE id = $1 AND user_id = $2`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'API Key not found.', 404);
    return successResponse(res, { api_key: result.rows[0] });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Update Key Name or Scopes
 */
router.patch('/:id', requireAuth('api_keys:manage'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, scopes } = req.body;

    const updates = [];
    const params = [id, req.user.id];

    if (name) {
      params.push(name.trim());
      updates.push(`name = $${params.length}`);
    }
    if (Array.isArray(scopes)) {
      params.push(scopes);
      updates.push(`scopes = $${params.length}`);
    }

    if (updates.length === 0) return errorResponse(res, 'INVALID_INPUT', 'No fields to update', 400);

    const updateRes = await db.query(
      `UPDATE api_keys SET ${updates.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING id, name, environment, key_prefix, scopes`,
      params
    );

    if (updateRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'API Key not found.', 404);

    const eventId = idGen.keyEvent();
    await db.query(
      `INSERT INTO api_key_events (id, api_key_id, event_type, details) VALUES ($1, $2, 'scope_changed', $3)`,
      [eventId, id, JSON.stringify({ updated_fields: req.body })]
    );

    return successResponse(res, { api_key: updateRes.rows[0] });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Rotate API Key
 */
router.post('/:id/rotate', requireAuth('api_keys:manage'), async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await db.query('SELECT * FROM api_keys WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (existing.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'API Key not found.', 404);

    const oldKey = existing.rows[0];
    const { secretKey, prefix, hash } = generateApiKey(oldKey.environment);

    await db.query(
      `UPDATE api_keys SET key_prefix = $1, key_hash = $2, revoked_at = NULL WHERE id = $3`,
      [prefix, hash, id]
    );

    const eventId = idGen.keyEvent();
    await db.query(
      `INSERT INTO api_key_events (id, api_key_id, event_type, details) VALUES ($1, $2, 'rotated', $3)`,
      [eventId, id, JSON.stringify({ old_prefix: oldKey.key_prefix, new_prefix: prefix })]
    );

    return successResponse(res, {
      id,
      name: oldKey.name,
      environment: oldKey.environment,
      key_prefix: prefix,
      secret_key: secretKey,
      warning: "The new secret key is only shown ONCE."
    });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Revoke API Key
 */
router.post('/:id/revoke', requireAuth('api_keys:manage'), async (req, res) => {
  try {
    const { id } = req.params;
    const resUpdate = await db.query(
      `UPDATE api_keys SET revoked_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, req.user.id]
    );
    if (resUpdate.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'API Key not found.', 404);

    const eventId = idGen.keyEvent();
    await db.query(`INSERT INTO api_key_events (id, api_key_id, event_type) VALUES ($1, $2, 'revoked')`, [eventId, id]);

    return successResponse(res, { message: 'API Key revoked successfully.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Restore API Key
 */
router.post('/:id/restore', requireAuth('api_keys:manage'), async (req, res) => {
  try {
    const { id } = req.params;
    const resUpdate = await db.query(
      `UPDATE api_keys SET revoked_at = NULL WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, req.user.id]
    );
    if (resUpdate.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'API Key not found.', 404);

    const eventId = idGen.keyEvent();
    await db.query(`INSERT INTO api_key_events (id, api_key_id, event_type) VALUES ($1, $2, 'restored')`, [eventId, id]);

    return successResponse(res, { message: 'API Key restored.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Delete API Key
 */
router.delete('/:id', requireAuth('api_keys:manage'), async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM api_keys WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    return successResponse(res, { message: 'API Key deleted.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Key Lifecycle History
 */
router.get('/:id/history', async (req, res) => {
  try {
    const { id } = req.params;
    const keyRes = await db.query('SELECT user_id FROM api_keys WHERE id = $1', [id]);
    if (keyRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'API Key not found.', 404);
    if (keyRes.rows[0].user_id !== req.user.id) return errorResponse(res, 'FORBIDDEN', 'Access denied.', 403);

    const eventsRes = await db.query(
      'SELECT id, event_type, details, ip_address, created_at FROM api_key_events WHERE api_key_id = $1 ORDER BY created_at DESC',
      [id]
    );
    return listResponse(res, eventsRes.rows);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Key Analytics
 */
router.get('/:id/analytics', async (req, res) => {
  try {
    const { id } = req.params;
    const range = req.query.range || '24h';
    const keyRes = await db.query('SELECT user_id FROM api_keys WHERE id = $1', [id]);
    if (keyRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'API Key not found.', 404);
    if (keyRes.rows[0].user_id !== req.user.id) return errorResponse(res, 'FORBIDDEN', 'Access denied.', 403);

    const analytics = await analyticsService.getApiKeyAnalytics(id, range);
    return successResponse(res, analytics);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
