const express = require('express');
const db = require('../../db');
const idGen = require('../../utils/id');
const { generateWebhookSecret } = require('../../utils/crypto');
const { requireAuth } = require('../../middleware/auth');
const webhookService = require('../../services/webhookService');
const { successResponse, errorResponse, listResponse } = require('../../utils/response');

const router = express.Router();

router.use(requireAuth());

/**
 * List Registered Webhooks
 */
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, url, description, secret, events, is_active, created_at, updated_at
       FROM webhooks WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    return listResponse(res, result.rows);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Register New Webhook
 */
router.post('/', async (req, res) => {
  try {
    const { url, description, events } = req.body;
    if (!url || !Array.isArray(events) || events.length === 0) {
      return errorResponse(res, 'INVALID_INPUT', 'url and non-empty events array are required.', 400);
    }

    const webhookId = idGen.webhook();
    const secret = generateWebhookSecret();

    const result = await db.query(
      `INSERT INTO webhooks (id, user_id, url, description, secret, events)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [webhookId, req.user.id, url.trim(), description || '', secret, events]
    );

    return successResponse(res, { webhook: result.rows[0] }, {}, 201);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Test Webhook Dispatch
 */
router.post('/:id/test', async (req, res) => {
  try {
    const { id } = req.params;
    const whRes = await db.query('SELECT * FROM webhooks WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (whRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Webhook not found.', 404);

    await webhookService.dispatchWebhook(req.user.id, 'execution.completed', {
      test_event: true,
      message: 'This is an automated test ping from Judge0 platform.'
    });

    return successResponse(res, { message: 'Test webhook event dispatched.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Deliveries History
 */
router.get('/:id/deliveries', async (req, res) => {
  try {
    const { id } = req.params;
    const whRes = await db.query('SELECT id FROM webhooks WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (whRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Webhook not found.', 404);

    const deliveriesRes = await db.query(
      `SELECT id, event_type, response_status, response_body, delivery_duration_ms, status, created_at
       FROM webhook_deliveries WHERE webhook_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [id]
    );
    return listResponse(res, deliveriesRes.rows);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Delete Webhook
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM webhooks WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    return successResponse(res, { message: 'Webhook deleted.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
