const express = require('express');
const crypto = require('crypto');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

/**
 * List all API keys for the current user
 */
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, name, key_prefix, last_used_at, created_at
       FROM api_keys
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ api_keys: result.rows });
  } catch (err) {
    console.error('[API Keys] List error:', err);
    res.status(500).json({ error: 'Failed to retrieve API keys' });
  }
});

/**
 * Generate a new API key
 */
router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    const keyName = (name && name.trim()) || 'Default API Key';

    // Generate secure random key: sk_live_<32 hex chars>
    const randomBytes = crypto.randomBytes(24).toString('hex');
    const apiKey = `sk_live_${randomBytes}`;
    const keyPrefix = apiKey.substring(0, 12) + '...';
    const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');

    const result = await db.query(
      `INSERT INTO api_keys (user_id, name, key_prefix, key_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, key_prefix, created_at`,
      [req.user.id, keyName, keyPrefix, keyHash]
    );

    const createdKey = result.rows[0];

    res.status(201).json({
      message: 'API Key generated successfully. Save this secret key now; you will not be able to see it again!',
      api_key: {
        ...createdKey,
        secret_key: apiKey // Provided ONLY once
      }
    });
  } catch (err) {
    console.error('[API Keys] Create error:', err);
    res.status(500).json({ error: 'Failed to create API key' });
  }
});

/**
 * Revoke (delete) an API key
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      'DELETE FROM api_keys WHERE id = $1 AND user_id = $2 RETURNING id, name',
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'API key not found or not owned by user' });
    }

    res.json({ message: `API Key '${result.rows[0].name}' revoked successfully` });
  } catch (err) {
    console.error('[API Keys] Delete error:', err);
    res.status(500).json({ error: 'Failed to revoke API key' });
  }
});

module.exports = router;
