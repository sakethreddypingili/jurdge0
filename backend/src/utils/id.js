const crypto = require('crypto');

function generateId(prefix = 'id') {
  const bytes = crypto.randomBytes(12).toString('hex');
  return `${prefix}_${bytes}`;
}

module.exports = {
  generateId,
  user: () => generateId('usr'),
  session: () => generateId('sess'),
  apiKey: () => generateId('key'),
  keyEvent: () => generateId('kev'),
  request: () => generateId('req'),
  execution: () => generateId('exec'),
  testSuite: () => generateId('ts'),
  testCase: () => generateId('tc'),
  batch: () => generateId('batch'),
  batchItem: () => generateId('bi'),
  webhook: () => generateId('whk'),
  webhookDelivery: () => generateId('whd'),
  auditLog: () => generateId('log')
};
