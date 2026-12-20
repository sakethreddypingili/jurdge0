const axios = require('axios');
const db = require('../db');
const idGen = require('../utils/id');
const { signPayload } = require('../utils/crypto');

/**
 * Webhook Dispatch Service
 */
async function dispatchWebhook(userId, eventType, payload) {
  try {
    const webhooksRes = await db.query(
      `SELECT id, url, secret, events FROM webhooks
       WHERE user_id = $1 AND is_active = true AND $2 = ANY(events)`,
      [userId, eventType]
    );

    if (webhooksRes.rows.length === 0) return;

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const payloadString = JSON.stringify({
      event: eventType,
      timestamp: parseInt(timestamp, 10),
      data: payload
    });

    for (const wh of webhooksRes.rows) {
      const deliveryId = idGen.webhookDelivery();
      const signature = signPayload(`${timestamp}.${payloadString}`, wh.secret);

      const start = Date.now();
      let status = 'failed';
      let statusCode = null;
      let respBody = null;

      try {
        const response = await axios.post(wh.url, payloadString, {
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-ID': deliveryId,
            'X-Webhook-Event': eventType,
            'X-Webhook-Timestamp': timestamp,
            'X-Webhook-Signature': `sha256=${signature}`
          },
          timeout: 5000
        });
        status = 'delivered';
        statusCode = response.status;
        respBody = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
      } catch (err) {
        status = 'failed';
        statusCode = err.response?.status || null;
        respBody = err.response?.data ? JSON.stringify(err.response.data) : err.message;
      }

      const durationMs = Date.now() - start;

      await db.query(
        `INSERT INTO webhook_deliveries (
          id, webhook_id, event_type, payload, response_status, response_body, delivery_duration_ms, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [deliveryId, wh.id, eventType, payloadString, statusCode, (respBody || '').substring(0, 1000), durationMs, status]
      );
    }
  } catch (err) {
    console.error('[Webhook Dispatch] Error:', err.message);
  }
}

module.exports = {
  dispatchWebhook
};
