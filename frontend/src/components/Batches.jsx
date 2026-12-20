import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Boxes, Clock, CheckCircle2, AlertCircle, RotateCw } from 'lucide-react';

export default function Batches({ user, onRequireAuth }) {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBatches = () => {
    if (!user) return;
    setLoading(true);
    api.getRequests({ type: 'BATCH', limit: 20 })
      .then(res => setBatches(res.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBatches();
  }, [user]);

  if (!user) {
    return (
      <div style={{ maxWidth: '800px', margin: '4rem auto', textAlign: 'center' }} className="glass-panel">
        <div style={{ padding: '3rem 2rem' }}>
          <h2 style={{ marginBottom: '0.75rem' }}>Authentication Required</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Sign in to view batch evaluation history and multi-problem runs.</p>
          <button onClick={onRequireAuth} className="btn btn-primary">Sign In</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Multi-Problem Batch Dashboard</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Monitor asynchronous and batch execution pipelines across contest questions.</p>
        </div>

        <button onClick={fetchBatches} className="btn btn-secondary" style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem', gap: '0.35rem' }}>
          <RotateCw size={13} />
          Refresh
        </button>
      </div>

      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#0b1120', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '0.75rem 1rem' }}>Request ID</th>
              <th style={{ padding: '0.75rem 1rem' }}>Execution Mode</th>
              <th style={{ padding: '0.75rem 1rem' }}>Status</th>
              <th style={{ padding: '0.75rem 1rem' }}>Submitted At</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading batches...</td></tr>
            ) : batches.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No batches submitted yet. Run a batch from the Playground.</td></tr>
            ) : (
              batches.map(b => (
                <tr key={b.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', color: '#38bdf8' }}>{b.id}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span className="badge badge-purple">BATCH</span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span className={`badge ${b.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{b.status}</span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)' }}>{new Date(b.created_at).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
