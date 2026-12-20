const API_BASE = '/api/v1';

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token && !headers['Authorization'] && !headers['X-API-Key']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorMsg = json.error?.message || json.message || `Request failed with status ${res.status}`;
    const err = new Error(errorMsg);
    err.code = json.error?.code;
    err.details = json.error?.details;
    err.status = res.status;
    throw err;
  }

  return json;
}

export const api = {
  // Auth
  login: (email, password) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name, email, password, company) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, company }) }),
  getMe: () => apiRequest('/auth/me'),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getSessions: () => apiRequest('/auth/sessions'),
  revokeSession: (id) => apiRequest(`/auth/sessions/${id}`, { method: 'DELETE' }),
  changePassword: (current_password, new_password) => apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify({ current_password, new_password }) }),

  // User & Account
  updateProfile: (data) => apiRequest('/me', { method: 'PATCH', body: JSON.stringify(data) }),
  getAccountLimits: () => apiRequest('/me/limits'),
  getAccountUsage: (range) => apiRequest(`/me/usage?range=${range || '24h'}`),

  // Languages
  getLanguages: () => apiRequest('/languages'),

  // Executions (Single)
  runSingle: (payload) => apiRequest('/executions', { method: 'POST', body: JSON.stringify(payload) }),
  getExecution: (id) => apiRequest(`/executions/${id}`),

  // Test Suites
  runTestSuite: (payload) => apiRequest('/test-suites', { method: 'POST', body: JSON.stringify(payload) }),
  getTestSuite: (id) => apiRequest(`/test-suites/${id}`),

  // Batches
  runBatch: (payload) => apiRequest('/batches', { method: 'POST', body: JSON.stringify(payload) }),
  getBatch: (id) => apiRequest(`/batches/${id}`),

  // Requests & History
  getRequests: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/requests?${qs}`);
  },
  getRequestDetail: (id) => apiRequest(`/requests/${id}`),

  // API Keys
  getApiKeys: () => apiRequest('/api-keys'),
  createApiKey: (payload) => apiRequest('/api-keys', { method: 'POST', body: JSON.stringify(payload) }),
  rotateApiKey: (id) => apiRequest(`/api-keys/${id}/rotate`, { method: 'POST' }),
  revokeApiKey: (id) => apiRequest(`/api-keys/${id}/revoke`, { method: 'POST' }),
  restoreApiKey: (id) => apiRequest(`/api-keys/${id}/restore`, { method: 'POST' }),
  deleteApiKey: (id) => apiRequest(`/api-keys/${id}`, { method: 'DELETE' }),
  getKeyHistory: (id) => apiRequest(`/api-keys/${id}/history`),
  getKeyAnalytics: (id, range) => apiRequest(`/api-keys/${id}/analytics?range=${range || '24h'}`),

  // Analytics
  getAnalyticsOverview: (range) => apiRequest(`/analytics/overview?range=${range || '24h'}`),
  getAnalyticsLanguages: (range) => apiRequest(`/analytics/languages?range=${range || '24h'}`),
  getAnalyticsTimeline: (range) => apiRequest(`/analytics/timeline?range=${range || '7d'}`),

  // Webhooks
  getWebhooks: () => apiRequest('/webhooks'),
  createWebhook: (payload) => apiRequest('/webhooks', { method: 'POST', body: JSON.stringify(payload) }),
  deleteWebhook: (id) => apiRequest(`/webhooks/${id}`, { method: 'DELETE' }),
  testWebhook: (id) => apiRequest(`/webhooks/${id}/test`, { method: 'POST' }),
  getWebhookDeliveries: (id) => apiRequest(`/webhooks/${id}/deliveries`),

  // Health
  getHealthDetailed: () => apiRequest('/health/detailed')
};
