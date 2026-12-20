import React, { useState, useEffect } from 'react';
import { api } from '../api';
import ApiDocs from './ApiDocs';
import { 
  Key, 
  BarChart3, 
  History, 
  Webhook, 
  FileCode, 
  Plus, 
  Trash2, 
  RotateCw, 
  Copy, 
  Check, 
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Clock,
  Activity,
  Zap
} from 'lucide-react';

export default function ApiHub({ user, onRequireAuth }) {
  const [subTab, setSubTab] = useState('docs'); // 'docs' | 'keys' | 'analytics' | 'history' | 'webhooks'
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // New Key Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyEnv, setNewKeyEnv] = useState('live');
  const [selectedScopes, setSelectedScopes] = useState([
    'executions:create',
    'executions:read',
    'test_suites:create',
    'test_suites:read',
    'batches:create',
    'batches:read',
    'usage:read'
  ]);
  const [createdSecret, setCreatedSecret] = useState(null);

  // Key Analytics State
  const [selectedKeyForAnalytics, setSelectedKeyForAnalytics] = useState(null);
  const [keyStats, setKeyStats] = useState(null);

  // Key Lifecycle History State
  const [lifecycleEvents, setLifecycleEvents] = useState([]);

  // Webhooks State
  const [webhooks, setWebhooks] = useState([]);
  const [newWebhookUrl, setNewWebhookUrl] = useState('');
  const [newWebhookDesc, setNewWebhookDesc] = useState('');
  const [selectedEvents, setSelectedEvents] = useState(['execution.completed', 'batch.completed']);
  const [createdWebhook, setCreatedWebhook] = useState(null);

  const AVAILABLE_SCOPES = [
    { id: 'executions:create', label: 'Create Single Execution', desc: 'Allows running single code snippets' },
    { id: 'executions:read', label: 'Read Execution Lineage', desc: 'Allows fetching execution results and metadata' },
    { id: 'test_suites:create', label: 'Create Test Suite', desc: 'Allows submitting multi-test case suites' },
    { id: 'test_suites:read', label: 'Read Test Suite', desc: 'Allows fetching test suite results' },
    { id: 'batches:create', label: 'Create Batch Job', desc: 'Allows submitting 100+ problem batches' },
    { id: 'batches:read', label: 'Read Batch Status', desc: 'Allows monitoring batch item progress' },
    { id: 'requests:read', label: 'Read All Requests', desc: 'Allows searching request history' },
    { id: 'usage:read', label: 'Read Telemetry', desc: 'Allows querying usage stats and percentiles' },
    { id: 'api_keys:manage', label: 'Manage API Keys', desc: 'Allows creating, rotating, and revoking keys' }
  ];

  const fetchKeys = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getApiKeys();
      setKeys(res.data || []);
      if (res.data && res.data.length > 0 && !selectedKeyForAnalytics) {
        setSelectedKeyForAnalytics(res.data[0].id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchKeyStats = async (keyId) => {
    if (!keyId) return;
    try {
      const res = await api.getKeyAnalytics(keyId);
      setKeyStats(res.data || null);
    } catch (err) {
      console.error('Failed to load key stats:', err);
    }
  };

  const fetchLifecycleEvents = async () => {
    if (!user) return;
    try {
      const res = await api.getKeyEvents();
      setLifecycleEvents(res.data || []);
    } catch (err) {
      console.error('Failed to load lifecycle events:', err);
    }
  };

  const fetchWebhooks = async () => {
    if (!user) return;
    try {
      const res = await api.getWebhooks();
      setWebhooks(res.data || []);
    } catch (err) {
      console.error('Failed to load webhooks:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchKeys();
      fetchLifecycleEvents();
      fetchWebhooks();
    }
  }, [user]);

  useEffect(() => {
    if (selectedKeyForAnalytics) {
      fetchKeyStats(selectedKeyForAnalytics);
    }
  }, [selectedKeyForAnalytics]);

  const handleCreateKey = async (e) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setError('');
    try {
      const res = await api.createApiKey({
        name: newKeyName,
        environment: newKeyEnv,
        scopes: selectedScopes
      });
      setCreatedSecret(res.data);
      setShowCreateModal(false);
      setNewKeyName('');
      fetchKeys();
      fetchLifecycleEvents();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRotateKey = async (keyId) => {
    if (!window.confirm('Are you sure you want to rotate this key? The old secret will be immediately revoked.')) return;
    setError('');
    try {
      const res = await api.rotateApiKey(keyId);
      setCreatedSecret(res.data);
      fetchKeys();
      fetchLifecycleEvents();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRevokeKey = async (keyId) => {
    if (!window.confirm('Are you sure you want to revoke this API key? This action is permanent.')) return;
    setError('');
    try {
      await api.revokeApiKey(keyId);
      fetchKeys();
      fetchLifecycleEvents();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateWebhook = async (e) => {
    e.preventDefault();
    if (!newWebhookUrl.trim()) return;
    setError('');
    try {
      const res = await api.createWebhook({
        url: newWebhookUrl,
        description: newWebhookDesc,
        events: selectedEvents
      });
      setCreatedWebhook(res.data.webhook);
      setNewWebhookUrl('');
      setNewWebhookDesc('');
      fetchWebhooks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteWebhook = async (id) => {
    if (!window.confirm('Delete this webhook endpoint?')) return;
    try {
      await api.deleteWebhook(id);
      fetchWebhooks();
    } catch (err) {
      setError(err.message);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id || 'copied');
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const toggleScope = (scopeId) => {
    if (selectedScopes.includes(scopeId)) {
      setSelectedScopes(selectedScopes.filter(s => s !== scopeId));
    } else {
      setSelectedScopes([...selectedScopes, scopeId]);
    }
  };

  const toggleWebhookEvent = (ev) => {
    if (selectedEvents.includes(ev)) {
      setSelectedEvents(selectedEvents.filter(e => e !== ev));
    } else {
      setSelectedEvents([...selectedEvents, ev]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Sub-tab Navigation */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          onClick={() => setSubTab('docs')}
          className={`btn ${subTab === 'docs' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '0.825rem', gap: '0.45rem' }}
        >
          <FileCode size={15} />
          Interactive Documentation
        </button>

        <button
          onClick={() => setSubTab('keys')}
          className={`btn ${subTab === 'keys' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '0.825rem', gap: '0.45rem' }}
        >
          <Key size={15} />
          API Keys ({keys.length})
        </button>

        <button
          onClick={() => setSubTab('analytics')}
          className={`btn ${subTab === 'analytics' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '0.825rem', gap: '0.45rem' }}
        >
          <BarChart3 size={15} />
          Key Analytics
        </button>

        <button
          onClick={() => setSubTab('history')}
          className={`btn ${subTab === 'history' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '0.825rem', gap: '0.45rem' }}
        >
          <History size={15} />
          Key Audit History
        </button>

        <button
          onClick={() => setSubTab('webhooks')}
          className={`btn ${subTab === 'webhooks' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '0.825rem', gap: '0.45rem' }}
        >
          <Webhook size={15} />
          Webhooks ({webhooks.length})
        </button>
      </div>

      {error && (
        <div style={{ padding: '0.75rem 1rem', background: 'rgba(244, 63, 94, 0.15)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-sm)', color: '#fda4af', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* 1. DOCUMENTATION & INTERACTIVE EXPLORER */}
      {subTab === 'docs' && (
        <ApiDocs />
      )}

      {/* 2. API KEYS MANAGER */}
      {subTab === 'keys' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Created Secret Warning Banner */}
          {createdSecret && (
            <div className="glass-panel" style={{ padding: '1.25rem', borderColor: '#38bdf8', background: 'rgba(56, 189, 248, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#38bdf8', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.5rem' }}>
                <ShieldCheck size={18} />
                New Secret API Key Generated
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                Please copy your secret key now. You will not be able to see it again!
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="text"
                  readOnly
                  value={createdSecret.secret_key}
                  style={{
                    flex: 1,
                    padding: '0.65rem 0.85rem',
                    background: '#070a12',
                    border: '1px solid #38bdf8',
                    borderRadius: 'var(--radius-sm)',
                    fontFamily: 'monospace',
                    color: '#38bdf8',
                    fontSize: '0.85rem'
                  }}
                />
                <button
                  onClick={() => copyToClipboard(createdSecret.secret_key, 'created_secret')}
                  className="btn btn-primary"
                  style={{ gap: '0.4rem' }}
                >
                  {copiedKey === 'created_secret' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === 'created_secret' ? 'Copied' : 'Copy Key'}
                </button>
                <button
                  onClick={() => setCreatedSecret(null)}
                  className="btn btn-secondary"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Active API Keys</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Production and testing API keys configured for your account.
              </p>
            </div>
            {user ? (
              <button onClick={() => setShowCreateModal(true)} className="btn btn-primary" style={{ gap: '0.4rem' }}>
                <Plus size={15} />
                Create New API Key
              </button>
            ) : (
              <button onClick={onRequireAuth} className="btn btn-primary" style={{ gap: '0.4rem' }}>
                Sign In to Manage Keys
              </button>
            )}
          </div>

          <div className="glass-panel" style={{ overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#0b1120', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Name & Prefix</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Environment</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Scopes</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Usage (24h)</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Last Used</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {keys.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No API keys generated yet. Click "Create New API Key" above.
                    </td>
                  </tr>
                ) : (
                  keys.map(k => (
                    <tr key={k.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <div style={{ fontWeight: 600, color: 'white' }}>{k.name}</div>
                        <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: '#38bdf8' }}>{k.key_prefix}••••••••</div>
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span className={`badge ${k.environment === 'live' ? 'badge-success' : 'badge-info'}`}>
                          {k.environment.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                          {(k.scopes || []).slice(0, 3).map(s => (
                            <span key={s} style={{ fontSize: '0.7rem', padding: '0.1rem 0.35rem', background: '#1e293b', borderRadius: '4px', color: 'var(--text-muted)' }}>
                              {s}
                            </span>
                          ))}
                          {(k.scopes || []).length > 3 && (
                            <span style={{ fontSize: '0.7rem', color: '#38bdf8' }}>+{(k.scopes || []).length - 3} more</span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: '#34d399' }}>
                        {(k.total_requests || 0).toLocaleString()} reqs
                      </td>
                      <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {k.last_used_at ? new Date(k.last_used_at).toLocaleTimeString() : 'Never'}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleRotateKey(k.id)}
                            className="btn btn-secondary"
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', gap: '0.3rem' }}
                            title="Rotate Key"
                          >
                            <RotateCw size={12} />
                            Rotate
                          </button>
                          <button
                            onClick={() => handleRevokeKey(k.id)}
                            className="btn btn-secondary"
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', color: '#fb7185', gap: '0.3rem' }}
                            title="Revoke Key"
                          >
                            <Trash2 size={12} />
                            Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. KEY ANALYTICS */}
      {subTab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Per-Key Telemetry & Latency</h3>
            {keys.length > 0 && (
              <select
                value={selectedKeyForAnalytics || ''}
                onChange={(e) => setSelectedKeyForAnalytics(e.target.value)}
                style={{
                  padding: '0.45rem 0.85rem',
                  background: '#0f172a',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'white',
                  fontSize: '0.85rem'
                }}
              >
                {keys.map(k => (
                  <option key={k.id} value={k.id}>{k.name} ({k.key_prefix}••••)</option>
                ))}
              </select>
            )}
          </div>

          {keyStats ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
              <div className="glass-panel" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.35rem' }}>
                  <Activity size={14} />
                  Total Requests (24h)
                </div>
                <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#38bdf8' }}>
                  {(keyStats.total_requests || 0).toLocaleString()}
                </div>
              </div>
              <div className="glass-panel" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.35rem' }}>
                  <ShieldCheck size={14} />
                  Success Rate
                </div>
                <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#34d399' }}>
                  {keyStats.success_rate || 100}%
                </div>
              </div>
              <div className="glass-panel" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.35rem' }}>
                  <Clock size={14} />
                  Avg Execution Time
                </div>
                <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#a78bfa' }}>
                  {keyStats.avg_latency || '0.015s'}
                </div>
              </div>
              <div className="glass-panel" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.35rem' }}>
                  <Zap size={14} />
                  P95 Latency
                </div>
                <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#fbbf24' }}>
                  {keyStats.p95_latency || '0.038s'}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No telemetry data available for this key yet.
            </div>
          )}
        </div>
      )}

      {/* 4. KEY AUDIT HISTORY */}
      {subTab === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>API Key Lifecycle & Security Log</h3>
          <div className="glass-panel" style={{ overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#0b1120', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Timestamp</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Event</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Key ID</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Client IP</th>
                </tr>
              </thead>
              <tbody>
                {lifecycleEvents.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No lifecycle events logged yet.
                    </td>
                  </tr>
                ) : (
                  lifecycleEvents.map(e => (
                    <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)' }}>
                        {new Date(e.created_at).toLocaleString()}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span className="badge badge-info">{e.event_type}</span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', color: '#38bdf8' }}>
                        {e.api_key_id}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)' }}>
                        {e.ip_address || '127.0.0.1'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. WEBHOOKS */}
      {subTab === 'webhooks' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.25rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Configured Webhook Endpoints</h3>
            <div className="glass-panel" style={{ overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#0b1120', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Endpoint URL</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Subscribed Events</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {webhooks.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No webhooks registered yet.
                      </td>
                    </tr>
                  ) : (
                    webhooks.map(w => (
                      <tr key={w.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <div style={{ fontWeight: 600, color: '#38bdf8', fontFamily: 'monospace' }}>{w.url}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{w.description || 'No description'}</div>
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                            {(w.events || []).map(ev => (
                              <span key={ev} style={{ fontSize: '0.7rem', padding: '0.1rem 0.35rem', background: '#1e293b', borderRadius: '4px', color: '#34d399' }}>
                                {ev}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                          <button
                            onClick={() => handleDeleteWebhook(w.id)}
                            className="btn btn-secondary"
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', color: '#fb7185' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Webhook Registration Form */}
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Register New Webhook</h3>
            <form onSubmit={handleCreateWebhook} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Payload URL (HTTPS)</label>
                <input
                  type="url"
                  placeholder="https://api.yourdomain.com/webhooks/judge0"
                  value={newWebhookUrl}
                  onChange={(e) => setNewWebhookUrl(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#070a12', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: 'white', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Description</label>
                <input
                  type="text"
                  placeholder="e.g. Production Auto Grader Listener"
                  value={newWebhookDesc}
                  onChange={(e) => setNewWebhookDesc(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#070a12', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: 'white', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Subscribe to Events</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.825rem' }}>
                  {['execution.completed', 'execution.failed', 'test_suite.completed', 'batch.completed'].map(ev => (
                    <label key={ev} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={selectedEvents.includes(ev)}
                        onChange={() => toggleWebhookEvent(ev)}
                      />
                      <span>{ev}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', gap: '0.4rem' }}>
                <Webhook size={15} />
                Register Webhook
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE API KEY MODAL */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '1rem'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '580px', padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Generate Scoped API Key</h3>
              <button onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>

            <form onSubmit={handleCreateKey} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Key Name</label>
                <input
                  type="text"
                  placeholder="e.g. Production Backend Service"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#070a12', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: 'white', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Environment</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setNewKeyEnv('live')}
                    style={{
                      flex: 1,
                      padding: '0.6rem',
                      borderRadius: 'var(--radius-sm)',
                      background: newKeyEnv === 'live' ? '#2563eb' : '#0f172a',
                      color: 'white',
                      border: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '0.85rem'
                    }}
                  >
                    Live Production (jc_live_...)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewKeyEnv('test')}
                    style={{
                      flex: 1,
                      padding: '0.6rem',
                      borderRadius: 'var(--radius-sm)',
                      background: newKeyEnv === 'test' ? '#2563eb' : '#0f172a',
                      color: 'white',
                      border: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '0.85rem'
                    }}
                  >
                    Test Sandbox (jc_test_...)
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Granular Permission Scopes</label>
                <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.45rem', padding: '0.5rem', background: '#070a12', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                  {AVAILABLE_SCOPES.map(sc => (
                    <label key={sc.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', cursor: 'pointer', fontSize: '0.825rem' }}>
                      <input
                        type="checkbox"
                        checked={selectedScopes.includes(sc.id)}
                        onChange={() => toggleScope(sc.id)}
                        style={{ marginTop: '0.2rem' }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, color: 'white' }}>{sc.label}</div>
                        <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>{sc.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ gap: '0.4rem' }}>
                  <Plus size={15} />
                  Generate Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
