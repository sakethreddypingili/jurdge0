import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { 
  BarChart3, 
  Activity, 
  Clock, 
  Cpu, 
  Zap, 
  CheckCircle2, 
  RotateCw 
} from 'lucide-react';

export default function AnalyticsView({ user, onRequireAuth }) {
  const [range, setRange] = useState('24h');
  const [overview, setOverview] = useState(null);
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [oRes, lRes] = await Promise.all([
        api.getAnalyticsOverview(range),
        api.getAnalyticsLanguages(range)
      ]);
      setOverview(oRes.data);
      setLanguages(lRes.data?.languages || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [user, range]);

  if (!user) {
    return (
      <div style={{ maxWidth: '800px', margin: '4rem auto', textAlign: 'center' }} className="glass-panel">
        <div style={{ padding: '3rem 2rem' }}>
          <h2 style={{ marginBottom: '0.75rem' }}>Authentication Required</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Sign in to view real-time latency percentiles, language distributions, and request volumes.</p>
          <button onClick={onRequireAuth} className="btn btn-primary">Sign In</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header & Range Selector */}
      <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Telemetry & Execution Analytics</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Real database metrics computed across sandboxed runs (no mock data).</p>
        </div>

        <div style={{ display: 'flex', gap: '0.35rem' }}>
          {['1h', '6h', '24h', '7d', '30d'].map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              style={{
                padding: '0.35rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                borderRadius: 'var(--radius-sm)',
                background: range === r ? '#2563eb' : '#1e293b',
                color: range === r ? 'white' : 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer'
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Top Metrics Cards */}
      {overview && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              <Activity size={13} />
              Total Requests
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#38bdf8', marginTop: '0.25rem' }}>
              {overview.requests?.total?.toLocaleString() || 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#34d399', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <CheckCircle2 size={12} />
              {overview.requests?.success_rate_percent}% Success Rate
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              <Clock size={13} />
              P50 Latency
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#34d399', marginTop: '0.25rem' }}>
              {overview.performance?.p50_latency_sec}s
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Median Execution Time</div>
          </div>

          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              <Zap size={13} />
              P95 Latency
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fbbf24', marginTop: '0.25rem' }}>
              {overview.performance?.p95_latency_sec}s
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>95th Percentile Tail</div>
          </div>

          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              <Cpu size={13} />
              Average Memory
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#a78bfa', marginTop: '0.25rem' }}>
              {overview.performance?.avg_memory_kb?.toLocaleString()} KB
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Sandbox Heap footprint</div>
          </div>
        </div>
      )}

      {/* Languages Breakdown */}
      <div className="glass-panel" style={{ padding: '1.25rem' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem' }}>Language Distribution & Performance</h3>
        {languages.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No language execution data recorded in this period.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#0b1120', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.65rem 1rem' }}>Language Runtime</th>
                <th style={{ padding: '0.65rem 1rem' }}>Total Runs</th>
                <th style={{ padding: '0.65rem 1rem' }}>Avg Time</th>
                <th style={{ padding: '0.65rem 1rem' }}>Avg Memory</th>
              </tr>
            </thead>
            <tbody>
              {languages.map(l => (
                <tr key={l.language} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.65rem 1rem', fontWeight: 600 }}>{l.language}</td>
                  <td style={{ padding: '0.65rem 1rem', color: '#38bdf8' }}>{l.count}</td>
                  <td style={{ padding: '0.65rem 1rem' }}>{l.avg_execution_time_sec}s</td>
                  <td style={{ padding: '0.65rem 1rem' }}>{l.avg_memory_kb} KB</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
