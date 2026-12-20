const express = require('express');
const db = require('../../db');
const idGen = require('../../utils/id');
const { requireAuth } = require('../../middleware/auth');
const idempotency = require('../../middleware/idempotency');
const executionEngine = require('../../services/executionEngine');
const { successResponse, errorResponse, listResponse } = require('../../utils/response');

const router = express.Router();

router.use(requireAuth('batches:read'));

/**
 * Submit Multi-Problem Batch
 */
router.post('/', requireAuth('batches:create'), idempotency, async (req, res) => {
  try {
    const { items = [], is_async = true } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return errorResponse(res, 'INVALID_INPUT', 'A non-empty items array is required.', 400);
    }

    const requestId = req.requestId || idGen.request();

    await db.query(
      `INSERT INTO requests (id, user_id, api_key_id, idempotency_key, execution_type, status, request_payload)
       VALUES ($1, $2, $3, $4, 'BATCH', 'processing', $5)`,
      [requestId, req.user.id, req.apiKey?.id || null, req.idempotencyKey || null, JSON.stringify(req.body)]
    );

    const batch = await executionEngine.runBatch({
      requestId,
      userId: req.user.id,
      apiKeyId: req.apiKey?.id,
      items,
      isAsync: is_async
    });

    return successResponse(res, batch, { request_id: requestId }, 201);
  } catch (err) {
    console.error('[Batches] Error:', err);
    return errorResponse(res, 'BATCH_FAILED', err.message, 500);
  }
});

/**
 * Get Batch Status & Summary
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const batchRes = await db.query('SELECT * FROM batches WHERE id = $1', [id]);
    if (batchRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Batch not found.', 404);

    const batch = batchRes.rows[0];
    if (batch.user_id !== req.user.id) return errorResponse(res, 'FORBIDDEN', 'Access denied.', 403);

    const itemsRes = await db.query('SELECT * FROM batch_items WHERE batch_id = $1 ORDER BY item_index ASC', [id]);

    return successResponse(res, {
      ...batch,
      items: itemsRes.rows
    });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Batch Items
 */
router.get('/:id/items', async (req, res) => {
  try {
    const { id } = req.params;
    const batchRes = await db.query('SELECT user_id FROM batches WHERE id = $1', [id]);
    if (batchRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Batch not found.', 404);
    if (batchRes.rows[0].user_id !== req.user.id) return errorResponse(res, 'FORBIDDEN', 'Access denied.', 403);

    const result = await db.query('SELECT * FROM batch_items WHERE batch_id = $1 ORDER BY item_index ASC', [id]);
    return listResponse(res, result.rows);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Batch Progress Stream/Polling
 */
router.get('/:id/progress', async (req, res) => {
  try {
    const { id } = req.params;
    const batchRes = await db.query(
      'SELECT id, status, total_items, completed_items, passed_items, progress FROM batches WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (batchRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Batch not found.', 404);
    return successResponse(res, batchRes.rows[0]);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
