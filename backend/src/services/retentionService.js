const db = require('../db');

/**
 * Retention Policy Service (24h raw data purge)
 */
async function purgeExpiredRawData() {
  try {
    const purgeTime = new Date().toISOString();

    const res = await db.query(
      `WITH deleted_requests AS (
        DELETE FROM requests WHERE expires_at < NOW() RETURNING id
      )
      SELECT COUNT(*) as count FROM deleted_requests;`
    );

    const purgedCount = parseInt(res.rows[0]?.count || '0', 10);
    if (purgedCount > 0) {
      console.log(`[Retention Job] Purged ${purgedCount} expired raw requests older than 24h at ${purgeTime}`);
    }
  } catch (err) {
    console.error('[Retention Job] Purge error:', err.message);
  }
}

function startRetentionScheduler() {
  // Run immediately on boot, then every hour
  purgeExpiredRawData();
  setInterval(purgeExpiredRawData, 3600000); // 1 hour
}

module.exports = {
  purgeExpiredRawData,
  startRetentionScheduler
};
