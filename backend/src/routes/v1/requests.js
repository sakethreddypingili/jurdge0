const express = require('express');
const db = require('../../db');
const { requireAuth } = require('../../middleware/auth');
const { successResponse, errorResponse, listResponse } = require('../../utils/response');

const router = express.Router();

router.use(requireAuth('requests:read'));

/**
 * List Requests with Filter & Pagination
 */
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const offset = (page - 1) * limit;

    const { type, status, search } = req.query;
    const conditions = ['r.user_id = $1'];
    const params = [req.user.id];

    if (type) {
      params.push(type.toUpperCase());
      conditions.push(`r.execution_type = $${params.length}`);
    }
    if (status) {
      params.push(status.toLowerCase());
      conditions.push(`r.status = $${params.length}`);
    }
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(r.id ILIKE $${params.length} OR r.idempotency_key ILIKE $${params.length})`);
    }

    const whereClause = conditions.join(' AND ');

    const countRes = await db.query(`SELECT COUNT(*) as total FROM requests r WHERE ${whereClause}`, params);
    const total = parseInt(countRes.rows[0].total, 10);

    const listQuery = `
      SELECT r.*,
             e.id as execution_id, e.language_name, e.status_description, e.execution_time, e.memory_used
      FROM requests r
      LEFT JOIN executions e ON e.request_id = r.id
      WHERE ${whereClause}
      ORDER BY r.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const dataRes = await db.query(listQuery, [...params, limit, offset]);

    return listResponse(res, dataRes.rows, {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
      has_next: offset + limit < total,
      has_prev: page > 1
    });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Request Lineage & Results by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const reqRes = await db.query('SELECT * FROM requests WHERE id = $1', [id]);
    if (reqRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Request not found.', 404);

    const requestRecord = reqRes.rows[0];
    if (requestRecord.user_id !== req.user.id) return errorResponse(res, 'FORBIDDEN', 'Access denied.', 403);

    // Fetch related executions, test suites, or batches
    let details = {};
    if (requestRecord.execution_type === 'SINGLE') {
      const execRes = await db.query('SELECT * FROM executions WHERE request_id = $1', [id]);
      details.execution = execRes.rows[0] || null;
    } else if (requestRecord.execution_type === 'TEST_SUITE') {
      const tsRes = await db.query('SELECT * FROM test_suites WHERE request_id = $1', [id]);
      if (tsRes.rows.length > 0) {
        const suite = tsRes.rows[0];
        const tcRes = await db.query('SELECT * FROM test_cases WHERE test_suite_id = $1 ORDER BY created_at ASC', [suite.id]);
        details.test_suite = { ...suite, test_cases: tcRes.rows };
      }
    } else if (requestRecord.execution_type === 'BATCH') {
      const bRes = await db.query('SELECT * FROM batches WHERE request_id = $1', [id]);
      if (bRes.rows.length > 0) {
        const batch = bRes.rows[0];
        const biRes = await db.query('SELECT * FROM batch_items WHERE batch_id = $1 ORDER BY item_index ASC', [batch.id]);
        details.batch = { ...batch, items: biRes.rows };
      }
    }

    return successResponse(res, {
      request: requestRecord,
      ...details
    });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
