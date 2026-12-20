const express = require('express');
const db = require('../../db');
const idGen = require('../../utils/id');
const { requireAuth } = require('../../middleware/auth');
const idempotency = require('../../middleware/idempotency');
const executionEngine = require('../../services/executionEngine');
const { successResponse, errorResponse } = require('../../utils/response');

const router = express.Router();

router.use(requireAuth('executions:read'));

/**
 * Execute Single Code Snippet
 */
router.post('/', requireAuth('executions:create'), idempotency, async (req, res) => {
  try {
    const { language_id, source_code, stdin, expected_output, cpu_time_limit, memory_limit } = req.body;

    if (!language_id || !source_code) {
      return errorResponse(res, 'INVALID_INPUT', 'language_id and source_code are required.', 400);
    }

    const requestId = req.requestId || idGen.request();

    // Insert unified request record
    await db.query(
      `INSERT INTO requests (id, user_id, api_key_id, idempotency_key, execution_type, status, request_payload)
       VALUES ($1, $2, $3, $4, 'SINGLE', 'processing', $5)`,
      [requestId, req.user.id, req.apiKey?.id || null, req.idempotencyKey || null, JSON.stringify(req.body)]
    );

    const execution = await executionEngine.runSingle({
      requestId,
      userId: req.user.id,
      apiKeyId: req.apiKey?.id,
      languageId: language_id,
      sourceCode: source_code,
      stdin,
      expectedOutput: expected_output,
      cpuLimit: cpu_time_limit,
      memoryLimit: memory_limit
    });

    return successResponse(res, {
      execution_id: execution.id,
      request_id: requestId,
      language_id: execution.language_id,
      language_name: execution.language_name,
      status: execution.status_description,
      status_id: execution.status_id,
      stdout: execution.stdout,
      stderr: execution.stderr,
      compile_output: execution.compile_output,
      execution_time: execution.execution_time ? parseFloat(execution.execution_time) : null,
      memory_used_kb: execution.memory_used ? parseFloat(execution.memory_used) : null,
      exit_code: execution.exit_code,
      created_at: execution.created_at,
      completed_at: execution.completed_at,
      expires_at: execution.expires_at
    }, { request_id: requestId }, 201);
  } catch (err) {
    console.error('[Executions] Post Error:', err);
    return errorResponse(res, 'EXECUTION_FAILED', err.message, 500);
  }
});

/**
 * Get Single Execution by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      'SELECT * FROM executions WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return errorResponse(res, 'NOT_FOUND', 'Execution not found.', 404);
    }

    const exec = result.rows[0];
    if (exec.user_id !== req.user.id) {
      return errorResponse(res, 'FORBIDDEN', 'Access denied: You do not own this execution.', 403);
    }

    return successResponse(res, { execution: exec });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Retry Execution
 */
router.post('/:id/retry', requireAuth('executions:create'), async (req, res) => {
  try {
    const { id } = req.params;
    const prevRes = await db.query('SELECT * FROM executions WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (prevRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Execution not found.', 404);

    const prev = prevRes.rows[0];
    const newReqId = idGen.request();

    await db.query(
      `INSERT INTO requests (id, user_id, api_key_id, execution_type, status)
       VALUES ($1, $2, $3, 'SINGLE', 'processing')`,
      [newReqId, req.user.id, req.apiKey?.id || null]
    );

    const newExec = await executionEngine.runSingle({
      requestId: newReqId,
      userId: req.user.id,
      apiKeyId: req.apiKey?.id,
      languageId: prev.language_id,
      sourceCode: prev.source_code,
      stdin: prev.stdin,
      expectedOutput: prev.expected_output
    });

    return successResponse(res, { execution: newExec, retried_from: id }, { request_id: newReqId }, 201);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Cancel Execution
 */
router.post('/:id/cancel', requireAuth('executions:cancel'), async (req, res) => {
  try {
    const { id } = req.params;
    const updateRes = await db.query(
      `UPDATE executions SET status_description = 'Cancelled', status_id = 14 WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, req.user.id]
    );
    if (updateRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Execution not found.', 404);
    return successResponse(res, { message: 'Execution cancelled.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
