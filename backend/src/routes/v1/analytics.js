const express = require('express');
const { requireAuth } = require('../../middleware/auth');
const analyticsService = require('../../services/analyticsService');
const { successResponse, errorResponse } = require('../../utils/response');

const router = express.Router();

router.use(requireAuth('usage:read'));

/**
 * Overview Analytics & Percentile Latencies
 */
router.get('/overview', async (req, res) => {
  try {
    const range = req.query.range || '24h';
    const data = await analyticsService.getOverview(req.user.id, range);
    return successResponse(res, data);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Languages Breakdown
 */
router.get('/languages', async (req, res) => {
  try {
    const range = req.query.range || '24h';
    const data = await analyticsService.getLanguagesBreakdown(req.user.id, range);
    return successResponse(res, { languages: data });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Timeline Activity
 */
router.get('/timeline', async (req, res) => {
  try {
    const range = req.query.range || '7d';
    const data = await analyticsService.getTimelineActivity(req.user.id, range);
    return successResponse(res, { timeline: data });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
