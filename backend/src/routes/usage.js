const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

/**
 * Get usage analytics for the current user
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;

    // Total submissions and status breakdown
    const summaryRes = await db.query(
      `SELECT 
        COUNT(*) as total_submissions,
        COUNT(*) FILTER (WHERE status_id = 3) as accepted_count,
        COUNT(*) FILTER (WHERE status_id = 4) as wrong_answer_count,
        COUNT(*) FILTER (WHERE status_id = 5) as time_limit_count,
        COUNT(*) FILTER (WHERE status_id = 6) as compilation_error_count,
        COUNT(*) FILTER (WHERE status_id >= 7 AND status_id <= 12) as runtime_error_count,
        COALESCE(AVG(execution_time), 0) as avg_execution_time,
        COALESCE(AVG(memory_used), 0) as avg_memory_used
       FROM submissions
       WHERE user_id = $1`,
      [userId]
    );

    // Languages distribution
    const langRes = await db.query(
      `SELECT 
        language_name,
        COUNT(*) as count
       FROM submissions
       WHERE user_id = $1
       GROUP BY language_name
       ORDER BY count DESC
       LIMIT 10`,
      [userId]
    );

    // Recent activity timeline (by day for last 14 days)
    const timelineRes = await db.query(
      `SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
       FROM submissions
       WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '14 days'
       GROUP BY DATE(created_at)
       ORDER BY date ASC`,
      [userId]
    );

    res.json({
      summary: summaryRes.rows[0],
      languages: langRes.rows,
      timeline: timelineRes.rows
    });
  } catch (err) {
    console.error('[Usage] Error:', err);
    res.status(500).json({ error: 'Failed to retrieve usage stats' });
  }
});

module.exports = router;
