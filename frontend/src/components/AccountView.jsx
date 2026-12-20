import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { 
  User, 
  Lock, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  Key, 
  Cpu, 
  Clock 
} from 'lucide-react';

export default function AccountView({ user, onRequireAuth, onLogout }) {
  const [sessions, setSessions] = useState([]);
  const [limits, setLimits] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState(null);

  const fetchData = async () => {
    if (!user) return;
    try {
      const [sRes, lRes] = await Promise.all([
        api.getSessions(),
        api.getAccountLimits()
      ]);
      setSessions(sRes.data || []);
      setLimits(lRes.data || null);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.changePassword(currentPassword, newPassword);
      setMsg({ type: 'success', text: 'Password updated successfully!' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await api.revokeSession(id);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (!user) {
    return (
      <div style={{ maxWidth: '800px', margin: '4rem auto', textAlign: 'center' }} className="glass-panel">
        <div style={{ padding: '3rem 2rem' }}>
          <h2 style={{ marginBottom: '0.75rem' }}>Authentication Required</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Sign in to manage your profile, security settings, and active sessions.</p>
          <button onClick={onRequireAuth} className="btn btn-primary">Sign In</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
      {/* Profile & Security */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <User size={18} color="#38bdf8" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>User Profile</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div><strong style={{ color: 'var(--text-muted)' }}>Name:</strong> {user.name}</div>
            <div><strong style={{ color: 'var(--text-muted)' }}>Email:</strong> {user.email}</div>
            <div><strong style={{ color: 'var(--text-muted)' }}>Role:</strong> <span className="badge badge-info">{user.role || 'developer'}</span></div>
            <div><strong style={{ color: 'var(--text-muted)' }}>User ID:</strong> <code style={{ color: '#38bdf8' }}>{user.id}</code></div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Lock size={18} color="#34d399" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Change Password</h3>
          </div>
          {msg && (
            <div style={{
              padding: '0.65rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              marginBottom: '1rem',
              background: msg.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
              color: msg.type === 'success' ? '#34d399' : '#fb7185',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}>
              {msg.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              {msg.text}
            </div>
          )}
          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Current Password:</div>
              <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} style={{ width: '100%' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>New Password:</div>
              <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} style={{ width: '100%' }} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: '0.5rem' }}>
              Update Password
            </button>
          </form>
        </div>
      </div>

      {/* Sessions & Limits */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <ShieldCheck size={18} color="#a78bfa" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Active Browser Sessions</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {sessions.map(s => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: '#0b1120', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>IP: {s.ip_address || 'Current'}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Active: {new Date(s.last_active_at).toLocaleString()}</div>
                </div>
                <button onClick={() => handleRevokeSession(s.id)} className="btn btn-danger" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem', gap: '0.25rem' }}>
                  <Trash2 size={11} />
                  Revoke
                </button>
              </div>
            ))}
          </div>
        </div>

        {limits && (
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Key size={18} color="#fbbf24" />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Platform Quotas & Limits</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.8rem' }}>
              <div style={{ padding: '0.65rem', background: '#0b1120', borderRadius: 'var(--radius-sm)' }}>Rate Limit: <strong style={{ color: '#38bdf8' }}>{limits.rate_limits?.requests_per_minute} RPM</strong></div>
              <div style={{ padding: '0.65rem', background: '#0b1120', borderRadius: 'var(--radius-sm)' }}>Max Batch: <strong style={{ color: '#38bdf8' }}>{limits.rate_limits?.max_batch_size} Problems</strong></div>
              <div style={{ padding: '0.65rem', background: '#0b1120', borderRadius: 'var(--radius-sm)' }}>CPU Timeout: <strong style={{ color: '#34d399' }}>{limits.sandbox_limits?.max_cpu_time_limit_sec}s</strong></div>
              <div style={{ padding: '0.65rem', background: '#0b1120', borderRadius: 'var(--radius-sm)' }}>Memory Limit: <strong style={{ color: '#34d399' }}>{limits.sandbox_limits?.max_memory_limit_kb / 1024} MB</strong></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
