const express = require('express');
const db = require('../../db');
const idGen = require('../../utils/id');
const { requireAuth } = require('../../middleware/auth');
const idempotency = require('../../middleware/idempotency');
const executionEngine = require('../../services/executionEngine');
const { successResponse, errorResponse, listResponse } = require('../../utils/response');

const router = express.Router();

router.use(requireAuth('test_suites:read'));

/**
 * Submit Multi-Test Case Suite
 */
router.post('/', requireAuth('test_suites:create'), idempotency, async (req, res) => {
  try {
    const { language_id, source_code, test_cases = [], is_async = false, cpu_time_limit, memory_limit } = req.body;

    if (!language_id || !source_code || !Array.isArray(test_cases) || test_cases.length === 0) {
      return errorResponse(res, 'INVALID_INPUT', 'language_id, source_code, and a non-empty test_cases array are required.', 400);
    }

    const requestId = req.requestId || idGen.request();

    await db.query(
      `INSERT INTO requests (id, user_id, api_key_id, idempotency_key, execution_type, status, request_payload)
       VALUES ($1, $2, $3, $4, 'TEST_SUITE', 'processing', $5)`,
      [requestId, req.user.id, req.apiKey?.id || null, req.idempotencyKey || null, JSON.stringify(req.body)]
    );

    const suite = await executionEngine.runTestSuite({
      requestId,
      userId: req.user.id,
      apiKeyId: req.apiKey?.id,
      languageId: language_id,
      sourceCode: source_code,
      testCases: test_cases,
      cpuLimit: cpu_time_limit,
      memoryLimit: memory_limit,
      isAsync: is_async
    });

    return successResponse(res, suite, { request_id: requestId }, 201);
  } catch (err) {
    console.error('[TestSuites] Error:', err);
    return errorResponse(res, 'TEST_SUITE_FAILED', err.message, 500);
  }
});

/**
 * Get Test Suite by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const suiteRes = await db.query('SELECT * FROM test_suites WHERE id = $1', [id]);
    if (suiteRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Test suite not found.', 404);

    const suite = suiteRes.rows[0];
    if (suite.user_id !== req.user.id) return errorResponse(res, 'FORBIDDEN', 'Access denied.', 403);

    const tcRes = await db.query('SELECT * FROM test_cases WHERE test_suite_id = $1 ORDER BY created_at ASC', [id]);

    return successResponse(res, {
      ...suite,
      test_cases: tcRes.rows
    });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Individual Test Cases for Suite
 */
router.get('/:id/test-cases', async (req, res) => {
  try {
    const { id } = req.params;
    const suiteRes = await db.query('SELECT user_id FROM test_suites WHERE id = $1', [id]);
    if (suiteRes.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'Test suite not found.', 404);
    if (suiteRes.rows[0].user_id !== req.user.id) return errorResponse(res, 'FORBIDDEN', 'Access denied.', 403);

    const result = await db.query('SELECT * FROM test_cases WHERE test_suite_id = $1 ORDER BY created_at ASC', [id]);
    return listResponse(res, result.rows);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
