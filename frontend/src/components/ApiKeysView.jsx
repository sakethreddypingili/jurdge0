import React, { useState, useEffect } from 'react';
import { Key, Plus, Trash2, Copy, Check, ShieldAlert, Code2, RefreshCw } from 'lucide-react';
import { api } from '../api';

export default function ApiKeysView({ user, onRequireAuth }) {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [newlyCreatedKey, setNewlyCreatedKey] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    if (user) {
      loadKeys();
    }
  }, [user]);

  async function loadKeys() {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getApiKeys();
      setKeys(res.api_keys || []);
    } catch (err) {
      console.error('Failed to load API keys:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateKey(e) {
    e.preventDefault();
    if (!keyName.trim()) return;
    try {
      const res = await api.createApiKey(keyName);
      setNewlyCreatedKey(res.api_key.secret_key);
      setKeyName('');
      setCreateModalOpen(false);
      loadKeys();
    } catch (err) {
      alert(err.message || 'Failed to create API key');
    }
  }

  async function handleRevokeKey(id, name) {
    if (!confirm(`Are you sure you want to revoke '${name}'? This action cannot be undone.`)) return;
    try {
      await api.revokeApiKey(id);
      loadKeys();
    } catch (err) {
      alert(err.message || 'Failed to revoke API key');
    }
  }

  function handleCopyNewKey() {
    if (newlyCreatedKey) {
      navigator.clipboard.writeText(newlyCreatedKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  }

  const curlSnippet = `curl -X POST http://129.225.66.130/api/submissions \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${newlyCreatedKey || 'YOUR_SECRET_API_KEY'}" \\
  -d '{
    "language_id": 71,
    "source_code": "print(\\"Executed via API Key!\\")"
  }'`;

  if (!user) {
    return (
      <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '10px' }}>Authentication Required</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '14px' }}>
          Please sign in or register to generate and manage your programmatic API keys.
        </p>
        <button className="btn btn-primary" onClick={onRequireAuth}>
          Sign In / Register
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 700 }}>API Keys & Integrations</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Authenticate programmatic HTTP requests to the Judge0 code execution engine
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              className="btn btn-secondary"
              style={{ padding: '8px 14px', fontSize: '13px' }}
              onClick={loadKeys}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
            </button>

            <button
              className="btn btn-primary"
              style={{ padding: '8px 16px', fontSize: '13px' }}
              onClick={() => setCreateModalOpen(true)}
            >
              <Plus size={15} />
              Generate New Key
            </button>
          </div>
        </div>

        {/* Keys Table */}
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Key Name</th>
                <th>Prefix</th>
                <th>Created</th>
                <th>Last Used</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Loading API keys...
                  </td>
                </tr>
              ) : keys.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    No active API keys found. Generate one to interact with the API programmatically!
                  </td>
                </tr>
              ) : (
                keys.map((k) => (
                  <tr key={k.id}>
                    <td style={{ fontWeight: 600 }}>{k.name}</td>
                    <td style={{ fontFamily: 'var(--code-font)', fontSize: '13px', color: 'var(--accent)' }}>
                      {k.key_prefix}
                    </td>
                    <td style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {new Date(k.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleString() : 'Never'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                        onClick={() => handleRevokeKey(k.id, k.name)}
                        title="Revoke Key"
                      >
                        <Trash2 size={13} />
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* API Quickstart Card */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Code2 size={18} color="var(--accent)" />
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Quick Integration Guide</h3>
          </div>

          <button
            className="btn btn-secondary"
            style={{ padding: '4px 10px', fontSize: '12px' }}
            onClick={() => {
              navigator.clipboard.writeText(curlSnippet);
              setCopiedSnippet(true);
              setTimeout(() => setCopiedSnippet(false), 2000);
            }}
          >
            {copiedSnippet ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
            {copiedSnippet ? 'Copied' : 'Copy cURL'}
          </button>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
          You can submit code to the platform via simple HTTP requests using the <code>X-API-Key</code> header:
        </p>

        <pre style={{
          background: '#070a12',
          padding: '16px',
          borderRadius: '8px',
          border: '1px solid var(--border-color)',
          fontFamily: 'var(--code-font)',
          fontSize: '13px',
          color: '#38bdf8',
          overflowX: 'auto',
          lineHeight: 1.5
        }}>
          {curlSnippet}
        </pre>
      </div>

      {/* Modal: Create Key */}
      {createModalOpen && (
        <div className="modal-backdrop" onClick={() => setCreateModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Generate API Key</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Name this key to easily identify its usage environment (e.g. CI/CD, Backend, CLI)
              </p>
            </div>

            <form onSubmit={handleCreateKey} style={{ padding: '24px' }}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>
                  Key Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Production Microservice"
                  className="input"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  autoFocus
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setCreateModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  Generate Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reveal Secret Key */}
      {newlyCreatedKey && (
        <div className="modal-backdrop" onClick={() => setNewlyCreatedKey(null)}>
          <div className="modal-card" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fbbf24', marginBottom: '6px' }}>
                <ShieldAlert size={20} />
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)' }}>Save Your API Key</h3>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                Please copy your secret key now. For security purposes, you will never be able to view this key again.
              </p>
            </div>

            <div style={{ padding: '24px' }}>
              <div style={{
                background: '#070a12',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '20px'
              }}>
                <code style={{ fontFamily: 'var(--code-font)', fontSize: '14px', color: '#38bdf8', wordBreak: 'break-all' }}>
                  {newlyCreatedKey}
                </code>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '13px', marginLeft: '12px', flexShrink: 0 }}
                  onClick={handleCopyNewKey}
                >
                  {copiedKey ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                  {copiedKey ? 'Copied' : 'Copy'}
                </button>
              </div>

              <button
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => setNewlyCreatedKey(null)}
              >
                I have safely stored this key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
