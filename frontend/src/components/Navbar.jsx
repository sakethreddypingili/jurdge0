import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { 
  Terminal, 
  Code2, 
  Layers, 
  Boxes, 
  Key, 
  BarChart3, 
  Settings, 
  LogOut, 
  User, 
  ShieldCheck, 
  AlertTriangle, 
  Activity 
} from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, user, onOpenAuth, onLogout }) {
  const [healthStatus, setHealthStatus] = useState('Checking...');
  const [isHealthy, setIsHealthy] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await api.getHealthDetailed();
        if (res.data?.cluster_status === 'healthy') {
          setHealthStatus('Cluster Online');
          setIsHealthy(true);
        } else {
          setHealthStatus('Cluster Degraded');
          setIsHealthy(false);
        }
      } catch (err) {
        setHealthStatus('Offline');
        setIsHealthy(false);
      }
    };
    check();
    const interval = setInterval(check, 15000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'playground', label: 'Playground', icon: Terminal },
    { id: 'submissions', label: 'Submissions', icon: Layers },
    { id: 'batches', label: 'Batches', icon: Boxes },
    { id: 'apihub', label: 'API & Keys', icon: Key },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'account', label: 'Account', icon: Settings }
  ];

  return (
    <header style={{
      borderBottom: '1px solid var(--border)',
      background: 'rgba(9, 13, 22, 0.92)',
      backdropFilter: 'blur(16px)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      <div style={{
        maxWidth: '1440px',
        margin: '0 auto',
        padding: '0.75rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Brand & Health Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div 
            onClick={() => setActiveTab('playground')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer' }}
          >
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.3)'
            }}>
              <Code2 size={20} strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem', letterSpacing: '-0.02em', color: '#f8fafc' }}>Judge0 Cloud</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Enterprise Code Platform</div>
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.25rem 0.65rem',
            borderRadius: '9999px',
            background: isHealthy ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
            border: `1px solid ${isHealthy ? 'rgba(16, 185, 129, 0.25)' : 'rgba(244, 63, 94, 0.25)'}`,
            fontSize: '0.75rem',
            fontWeight: 500,
            color: isHealthy ? '#34d399' : '#fb7185'
          }}>
            <span className="pulse-dot" style={{ background: isHealthy ? '#10b981' : '#f43f5e' }} />
            {healthStatus}
          </div>
        </div>

        {/* Center Nav Links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.45rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.85rem',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? 'white' : 'var(--text-muted)',
                  background: isActive ? '#1e293b' : 'transparent',
                  border: isActive ? '1px solid var(--border-subtle)' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <Icon size={16} strokeWidth={isActive ? 2.2 : 1.8} color={isActive ? '#38bdf8' : 'currentColor'} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* User Auth Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div 
                onClick={() => setActiveTab('account')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.35rem 0.75rem',
                  background: 'rgba(30, 41, 59, 0.6)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer'
                }}
              >
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: '#2563eb',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 600
                }}>
                  {user.name ? user.name[0].toUpperCase() : 'U'}
                </div>
                <span style={{ fontSize: '0.825rem', fontWeight: 500 }}>{user.name || user.email}</span>
              </div>
              <button 
                onClick={onLogout}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', gap: '0.35rem' }}
              >
                <LogOut size={14} />
                Logout
              </button>
            </div>
          ) : (
            <button 
              onClick={onOpenAuth}
              className="btn btn-primary"
              style={{ padding: '0.45rem 1rem', fontSize: '0.85rem', gap: '0.4rem' }}
            >
              <User size={15} />
              Sign In / Register
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
