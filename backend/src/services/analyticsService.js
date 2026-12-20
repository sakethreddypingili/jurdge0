const db = require('../db');

function parseTimeRange(rangeStr = '24h') {
  switch (rangeStr) {
    case '1h': return "INTERVAL '1 hour'";
    case '6h': return "INTERVAL '6 hours'";
    case '7d': return "INTERVAL '7 days'";
    case '30d': return "INTERVAL '30 days'";
    case '24h':
    default: return "INTERVAL '24 hours'";
  }
}

async function getOverview(userId, range = '24h') {
  const interval = parseTimeRange(range);

  // Current period query
  const currRes = await db.query(
    `SELECT
      COUNT(*) as total_requests,
      COUNT(*) FILTER (WHERE status = 'completed') as successful_requests,
      COUNT(*) FILTER (WHERE status = 'failed') as failed_requests,
      COUNT(DISTINCT api_key_id) as active_api_keys
     FROM requests
     WHERE user_id = $1 AND created_at >= NOW() - ${interval}`,
    [userId]
  );

  // Executions telemetry
  const execRes = await db.query(
    `SELECT
      COUNT(*) as total_executions,
      COUNT(*) FILTER (WHERE status_id = 3) as accepted_count,
      COUNT(*) FILTER (WHERE status_id = 6) as compile_error_count,
      COUNT(*) FILTER (WHERE status_id >= 7 AND status_id <= 12) as runtime_error_count,
      COUNT(*) FILTER (WHERE status_id = 5) as time_limit_count,
      COALESCE(AVG(execution_time), 0) as avg_execution_time,
      COALESCE(AVG(memory_used), 0) as avg_memory_used,
      COALESCE(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY execution_time), 0) as p50_time,
      COALESCE(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY execution_time), 0) as p95_time,
      COALESCE(PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY execution_time), 0) as p99_time
     FROM executions
     WHERE user_id = $1 AND created_at >= NOW() - ${interval}`,
    [userId]
  );

  const curr = currRes.rows[0];
  const exec = execRes.rows[0];
  const total = parseInt(curr.total_requests || '0', 10);
  const successful = parseInt(curr.successful_requests || '0', 10);

  return {
    time_range: range,
    requests: {
      total,
      successful,
      failed: parseInt(curr.failed_requests || '0', 10),
      success_rate_percent: total > 0 ? parseFloat(((successful / total) * 100).toFixed(1)) : 100.0,
      active_api_keys: parseInt(curr.active_api_keys || '0', 10)
    },
    performance: {
      total_executions: parseInt(exec.total_executions || '0', 10),
      avg_execution_time_sec: parseFloat(parseFloat(exec.avg_execution_time).toFixed(4)),
      avg_memory_kb: Math.round(parseFloat(exec.avg_memory_used)),
      p50_latency_sec: parseFloat(parseFloat(exec.p50_time).toFixed(4)),
      p95_latency_sec: parseFloat(parseFloat(exec.p95_time).toFixed(4)),
      p99_latency_sec: parseFloat(parseFloat(exec.p99_time).toFixed(4))
    },
    status_breakdown: {
      accepted: parseInt(exec.accepted_count || '0', 10),
      compilation_errors: parseInt(exec.compile_error_count || '0', 10),
      runtime_errors: parseInt(exec.runtime_error_count || '0', 10),
      time_limit_exceeded: parseInt(exec.time_limit_count || '0', 10)
    }
  };
}

async function getLanguagesBreakdown(userId, range = '24h') {
  const interval = parseTimeRange(range);
  const res = await db.query(
    `SELECT
      language_name,
      COUNT(*) as count,
      COALESCE(AVG(execution_time), 0) as avg_time,
      COALESCE(AVG(memory_used), 0) as avg_memory
     FROM executions
     WHERE user_id = $1 AND created_at >= NOW() - ${interval}
     GROUP BY language_name
     ORDER BY count DESC`,
    [userId]
  );
  return res.rows.map(r => ({
    language: r.language_name,
    count: parseInt(r.count, 10),
    avg_execution_time_sec: parseFloat(parseFloat(r.avg_time).toFixed(4)),
    avg_memory_kb: Math.round(parseFloat(r.avg_memory))
  }));
}

async function getTimelineActivity(userId, range = '7d') {
  const interval = parseTimeRange(range);
  const res = await db.query(
    `SELECT
      DATE_TRUNC('hour', created_at) as timestamp,
      COUNT(*) as total_requests,
      COUNT(*) FILTER (WHERE status = 'completed') as successful
     FROM requests
     WHERE user_id = $1 AND created_at >= NOW() - ${interval}
     GROUP BY DATE_TRUNC('hour', created_at)
     ORDER BY timestamp ASC`,
    [userId]
  );
  return res.rows.map(r => ({
    timestamp: r.timestamp,
    total_requests: parseInt(r.total_requests, 10),
    successful: parseInt(r.successful, 10)
  }));
}

async function getApiKeyAnalytics(apiKeyId, range = '24h') {
  const interval = parseTimeRange(range);
  const res = await db.query(
    `SELECT
      COUNT(*) as total_requests,
      COUNT(*) FILTER (WHERE status = 'completed') as successful,
      COUNT(*) FILTER (WHERE status = 'failed') as failed
     FROM requests
     WHERE api_key_id = $1 AND created_at >= NOW() - ${interval}`,
    [apiKeyId]
  );

  const execRes = await db.query(
    `SELECT
      COUNT(*) as total_executions,
      COALESCE(AVG(execution_time), 0) as avg_time,
      COALESCE(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY execution_time), 0) as p50,
      COALESCE(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY execution_time), 0) as p95,
      COALESCE(PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY execution_time), 0) as p99
     FROM executions
     WHERE api_key_id = $1 AND created_at >= NOW() - ${interval}`,
    [apiKeyId]
  );

  const row = res.rows[0];
  const eRow = execRes.rows[0];

  return {
    api_key_id: apiKeyId,
    time_range: range,
    total_requests: parseInt(row.total_requests || '0', 10),
    successful_requests: parseInt(row.successful || '0', 10),
    failed_requests: parseInt(row.failed || '0', 10),
    executions: parseInt(eRow.total_executions || '0', 10),
    latency: {
      avg_sec: parseFloat(parseFloat(eRow.avg_time).toFixed(4)),
      p50_sec: parseFloat(parseFloat(eRow.p50).toFixed(4)),
      p95_sec: parseFloat(parseFloat(eRow.p95).toFixed(4)),
      p99_sec: parseFloat(parseFloat(eRow.p99).toFixed(4))
    }
  };
}

module.exports = {
  getOverview,
  getLanguagesBreakdown,
  getTimelineActivity,
  getApiKeyAnalytics
};
