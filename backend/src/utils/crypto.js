const crypto = require('crypto');

function hashSecret(secret) {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

function generateApiKey(environment = 'live') {
  const envPrefix = environment === 'test' ? 'jc_test_' : 'jc_live_';
  const randomBytes = crypto.randomBytes(24).toString('hex');
  const secretKey = `${envPrefix}${randomBytes}`;
  const prefix = `${envPrefix}${randomBytes.substring(0, 6)}...`;
  const hash = hashSecret(secretKey);

  return {
    secretKey,
    prefix,
    hash
  };
}

function generateWebhookSecret() {
  const randomBytes = crypto.randomBytes(24).toString('hex');
  return `whsec_${randomBytes}`;
}

function signPayload(payloadString, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(payloadString)
    .digest('hex');
}

module.exports = {
  hashSecret,
  generateApiKey,
  generateWebhookSecret,
  signPayload
};
