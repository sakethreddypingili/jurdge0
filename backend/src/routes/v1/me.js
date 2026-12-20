const express = require('express');
const db = require('../../db');
const { requireAuth } = require('../../middleware/auth');
const analyticsService = require('../../services/analyticsService');
const { successResponse, errorResponse } = require('../../utils/response');

const router = express.Router();

router.use(requireAuth());

/**
 * Get Profile
 */
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, email, name, company, role, created_at, updated_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'User not found', 404);
    return successResponse(res, { user: result.rows[0] });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Update Profile
 */
router.patch('/', async (req, res) => {
  try {
    const { name, company } = req.body;
    const updates = [];
    const params = [req.user.id];

    if (name) {
      params.push(name.trim());
      updates.push(`name = $${params.length}`);
    }
    if (company !== undefined) {
      params.push(company.trim());
      updates.push(`company = $${params.length}`);
    }

    if (updates.length === 0) {
      return errorResponse(res, 'INVALID_INPUT', 'No fields to update', 400);
    }

    updates.push('updated_at = NOW()');
    const result = await db.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $1 RETURNING id, email, name, company, role, updated_at`,
      params
    );

    return successResponse(res, { user: result.rows[0] });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Usage
 */
router.get('/usage', async (req, res) => {
  try {
    const range = req.query.range || '24h';
    const overview = await analyticsService.getOverview(req.user.id, range);
    return successResponse(res, overview);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Account Limits
 */
router.get('/limits', async (req, res) => {
  return successResponse(res, {
    rate_limits: {
      requests_per_minute: 120,
      requests_per_hour: 3600,
      concurrent_executions: 10,
      max_batch_size: 50,
      max_test_cases_per_suite: 500
    },
    sandbox_limits: {
      max_cpu_time_limit_sec: 15.0,
      max_memory_limit_kb: 512000,
      max_stack_limit_kb: 128000,
      max_file_size_kb: 4096
    },
    retention: {
      raw_execution_data_hours: 24,
      aggregate_analytics_retention_days: 90
    }
  });
});

/**
 * Get Activity Timeline
 */
router.get('/activity', async (req, res) => {
  try {
    const range = req.query.range || '7d';
    const timeline = await analyticsService.getTimelineActivity(req.user.id, range);
    return successResponse(res, { timeline });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
