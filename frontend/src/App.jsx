import React, { useState, useEffect } from 'react';
import { api } from './api';
import Navbar from './components/Navbar';
import Playground from './components/Playground';
import Submissions from './components/Submissions';
import Batches from './components/Batches';
import ApiHub from './components/ApiHub';
import AnalyticsView from './components/AnalyticsView';
import AccountView from './components/AccountView';
import AuthModal from './components/AuthModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('playground');
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.getMe()
        .then(res => {
          if (res.data?.user) setUser(res.data.user);
        })
        .catch(() => {
          localStorage.removeItem('token');
        })
        .finally(() => setAppReady(true));
    } else {
      setAppReady(true);
    }
  }, []);

  const handleLogout = () => {
    api.logout().catch(console.error);
    localStorage.removeItem('token');
    setUser(null);
    setActiveTab('playground');
  };

  if (!appReady) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)' }}>
          <span className="pulse-dot" /> Initializing Judge0 Platform...
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1 }}>
        {activeTab === 'playground' && (
          <Playground user={user} onRequireAuth={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'submissions' && (
          <Submissions user={user} onRequireAuth={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'batches' && (
          <Batches user={user} onRequireAuth={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'apihub' && (
          <ApiHub user={user} onRequireAuth={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'analytics' && (
          <AnalyticsView user={user} onRequireAuth={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'account' && (
          <AccountView user={user} onRequireAuth={() => setAuthModalOpen(true)} onLogout={handleLogout} />
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(u) => setUser(u)}
      />

      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '1rem 1.5rem',
        textAlign: 'center',
        fontSize: '0.75rem',
        color: 'var(--text-subtle)',
        background: 'rgba(9, 13, 22, 0.95)'
      }}>
        Judge0 Enterprise Code Execution Engine • Oracle Cloud Infrastructure • Production API v1.0.0
      </footer>
    </div>
  );
}
