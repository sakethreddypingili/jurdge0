const express = require('express');
const db = require('../../db');
const judge0 = require('../../services/judge0');
const { successResponse, errorResponse } = require('../../utils/response');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const dbCheck = await db.query('SELECT 1 as ok');
    const judge0Check = await judge0.checkHealth();

    const isHealthy = dbCheck.rows.length > 0 && judge0Check.status === 'healthy';

    return successResponse(res, {
      status: isHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      uptime_seconds: process.uptime()
    });
  } catch (err) {
    return errorResponse(res, 'HEALTH_CHECK_FAILED', err.message, 503);
  }
});

router.get('/detailed', async (req, res) => {
  const components = {
    backend: { status: 'healthy', uptime_sec: process.uptime(), memory_rss_mb: Math.round(process.memoryUsage().rss / 1024 / 1024) },
    database: { status: 'unknown' },
    judge0_engine: { status: 'unknown' }
  };

  try {
    const dbStart = Date.now();
    await db.query('SELECT 1');
    components.database = { status: 'healthy', latency_ms: Date.now() - dbStart, pool_total: db.pool.totalCount, pool_idle: db.pool.idleCount };
  } catch (err) {
    components.database = { status: 'unhealthy', error: err.message };
  }

  try {
    const jRes = await judge0.checkHealth();
    components.judge0_engine = { status: jRes.status, worker_pool: 'cgroup-v1-isolate', endpoint: judge0.JUDGE0_URL };
  } catch (err) {
    components.judge0_engine = { status: 'unhealthy', error: err.message };
  }

  const allHealthy = Object.values(components).every(c => c.status === 'healthy');

  return successResponse(res, {
    cluster_status: allHealthy ? 'healthy' : 'degraded',
    components
  });
});

module.exports = router;
