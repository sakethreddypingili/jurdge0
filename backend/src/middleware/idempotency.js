const db = require('../db');
const { errorResponse } = require('../utils/response');

/**
 * Idempotency Protection Middleware
 */
async function idempotencyMiddleware(req, res, next) {
  const idempotencyKey = req.headers['idempotency-key'];
  if (!idempotencyKey || req.method !== 'POST') {
    return next();
  }

  const userId = req.user?.id;
  if (!userId) {
    return next();
  }

  try {
    const existing = await db.query(
      `SELECT r.id as request_id, r.execution_type, r.status, r.created_at,
              e.id as execution_id, e.status_description, e.stdout, e.stderr, e.compile_output, e.execution_time, e.memory_used
       FROM requests r
       LEFT JOIN executions e ON e.request_id = r.id
       WHERE r.user_id = $1 AND r.idempotency_key = $2 AND r.created_at > NOW() - INTERVAL '24 hours'`,
      [userId, idempotencyKey.trim()]
    );

    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      return res.status(200).json({
        success: true,
        data: {
          idempotent_replay: true,
          request_id: row.request_id,
          execution_type: row.execution_type,
          status: row.status,
          execution: row.execution_id ? {
            id: row.execution_id,
            status: row.status_description,
            stdout: row.stdout,
            stderr: row.stderr,
            compile_output: row.compile_output,
            execution_time: row.execution_time,
            memory_used: row.memory_used
          } : null
        },
        meta: {
          request_id: req.requestId,
          idempotency_key: idempotencyKey,
          timestamp: new Date().toISOString()
        }
      });
    }

    req.idempotencyKey = idempotencyKey.trim();
    next();
  } catch (err) {
    console.error('[Idempotency] Error:', err);
    next();
  }
}

module.exports = idempotencyMiddleware;
