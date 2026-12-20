const express = require('express');
const db = require('../db');
const judge0 = require('../services/judge0');

const router = express.Router();

/**
 * Deep health check endpoint
 */
router.get('/', async (req, res) => {
  const startTime = Date.now();
  const checks = {
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: { status: 'unknown' },
    judge0: { status: 'unknown' },
    memory: process.memoryUsage()
  };

  let isHealthy = true;

  // 1. Check PostgreSQL
  try {
    const dbStart = Date.now();
    await db.query('SELECT 1');
    checks.database = {
      status: 'healthy',
      latency_ms: Date.now() - dbStart
    };
  } catch (err) {
    checks.database = {
      status: 'unhealthy',
      error: err.message
    };
    isHealthy = false;
  }

  // 2. Check Judge0
  try {
    const judge0Res = await judge0.checkHealth();
    checks.judge0 = judge0Res;
    if (judge0Res.status !== 'healthy') {
      isHealthy = false;
    }
  } catch (err) {
    checks.judge0 = {
      status: 'unhealthy',
      error: err.message
    };
    isHealthy = false;
  }

  const statusCode = isHealthy ? 200 : 503;
  res.status(statusCode).json({
    status: isHealthy ? 'healthy' : 'degraded',
    total_latency_ms: Date.now() - startTime,
    checks
  });
});

module.exports = router;
