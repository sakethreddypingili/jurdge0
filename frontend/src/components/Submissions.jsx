import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { 
  Search, 
  RotateCw, 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  X, 
  Layers, 
  Clock, 
  Cpu, 
  Activity, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

export default function Submissions({ user, onRequireAuth }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const fetchRequests = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getRequests({
        page,
        limit: 15,
        type: typeFilter || undefined,
        status: statusFilter || undefined,
        search: search || undefined
      });
      setRequests(res.data || []);
      setPagination(res.meta?.pagination || {});
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [user, page, typeFilter, statusFilter]);

  const handleOpenDetail = async (reqId) => {
    setDrawerLoading(true);
    try {
      const res = await api.getRequestDetail(reqId);
      setSelectedRequest(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setDrawerLoading(false);
    }
  };

  if (!user) {
    return (
      <div style={{ maxWidth: '800px', margin: '4rem auto', textAlign: 'center' }} className="glass-panel">
        <div style={{ padding: '3rem 2rem' }}>
          <h2 style={{ marginBottom: '0.75rem' }}>Authentication Required</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Sign in to view your execution history, test suites, and batch submissions.</p>
          <button onClick={onRequireAuth} className="btn btn-primary">Sign In</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header & Filter Controls */}
      <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Submissions & Request Lineage</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Audit execution history, status, memory, and runtime diagnostics (24h retention policy).</p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={14} style={{ position: 'absolute', left: '0.65rem', color: 'var(--text-subtle)' }} />
            <input
              placeholder="Search Request ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchRequests()}
              style={{ width: '190px', fontSize: '0.8rem', paddingLeft: '2rem' }}
            />
          </div>

          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} style={{ fontSize: '0.8rem' }}>
            <option value="">All Types</option>
            <option value="SINGLE">Single</option>
            <option value="TEST_SUITE">Test Suite</option>
            <option value="BATCH">Batch</option>
          </select>

          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} style={{ fontSize: '0.8rem' }}>
            <option value="">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="processing">Processing</option>
          </select>

          <button onClick={fetchRequests} className="btn btn-secondary" style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem', gap: '0.35rem' }}>
            <RotateCw size={13} />
            Refresh
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#0b1120', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '0.75rem 1rem' }}>Request ID</th>
              <th style={{ padding: '0.75rem 1rem' }}>Type</th>
              <th style={{ padding: '0.75rem 1rem' }}>Language</th>
              <th style={{ padding: '0.75rem 1rem' }}>Status</th>
              <th style={{ padding: '0.75rem 1rem' }}>Time</th>
              <th style={{ padding: '0.75rem 1rem' }}>Memory</th>
              <th style={{ padding: '0.75rem 1rem' }}>Submitted At</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading history...</td></tr>
            ) : requests.length === 0 ? (
              <tr><td colSpan={8} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No submissions found matching criteria.</td></tr>
            ) : (
              requests.map(req => (
                <tr
                  key={req.id}
                  onClick={() => handleOpenDetail(req.id)}
                  style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.15s ease' }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#1e293b'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', color: '#38bdf8' }}>{req.id}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span className="badge badge-purple">{req.execution_type}</span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>{req.language_name || 'Multi-Lang'}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span className={`badge ${req.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{req.status}</span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>{req.execution_time ? `${req.execution_time}s` : '—'}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>{req.memory_used ? `${Math.round(req.memory_used)} KB` : '—'}</td>
                  <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)' }}>{new Date(req.created_at).toLocaleTimeString()}</td>
                  <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                    <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', gap: '0.3rem' }}>
                      <Eye size={12} />
                      Inspect
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Bar */}
        <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span>Page {pagination.page || 1} of {pagination.total_pages || 1} ({pagination.total || 0} Total Requests)</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              disabled={!pagination.has_prev}
              onClick={() => setPage(page - 1)}
              className="btn btn-secondary"
              style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem', gap: '0.3rem' }}
            >
              <ChevronLeft size={13} />
              Previous
            </button>
            <button
              disabled={!pagination.has_next}
              onClick={() => setPage(page + 1)}
              className="btn btn-secondary"
              style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem', gap: '0.3rem' }}
            >
              Next
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Inspector Drawer / Modal */}
      {selectedRequest && (
        <div style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: '560px',
          background: '#090d16',
          borderLeft: '1px solid var(--border)',
          boxShadow: '-8px 0 24px rgba(0,0,0,0.5)',
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          padding: '1.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Request Inspector</h3>
              <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#38bdf8' }}>{selectedRequest.request?.id}</div>
            </div>
            <button onClick={() => setSelectedRequest(null)} className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem', gap: '0.3rem' }}>
              <X size={14} />
              Close
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.825rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', padding: '0.75rem', background: '#0f172a', borderRadius: 'var(--radius-sm)' }}>
              <div><strong>Type:</strong> {selectedRequest.request?.execution_type}</div>
              <div><strong>Status:</strong> {selectedRequest.request?.status}</div>
              <div><strong>Created:</strong> {new Date(selectedRequest.request?.created_at).toLocaleString()}</div>
              <div><strong>Expires In:</strong> ~24 hours</div>
            </div>

            {selectedRequest.execution && (
              <>
                <div>
                  <strong>Source Code:</strong>
                  <pre style={{ marginTop: '0.3rem', padding: '0.75rem', background: '#0b1120', borderRadius: 'var(--radius-sm)', color: '#e2e8f0', maxHeight: '180px', overflowY: 'auto' }}>
                    {selectedRequest.execution.source_code}
                  </pre>
                </div>

                <div>
                  <strong>Standard Output:</strong>
                  <pre style={{ marginTop: '0.3rem', padding: '0.75rem', background: '#0b1120', borderRadius: 'var(--radius-sm)', color: '#38bdf8', maxHeight: '120px', overflowY: 'auto' }}>
                    {selectedRequest.execution.stdout || '(None)'}
                  </pre>
                </div>

                {selectedRequest.execution.stderr && (
                  <div>
                    <strong style={{ color: '#fb7185' }}>Standard Error:</strong>
                    <pre style={{ marginTop: '0.3rem', padding: '0.75rem', background: 'rgba(244, 63, 94, 0.1)', borderRadius: 'var(--radius-sm)', color: '#fb7185' }}>
                      {selectedRequest.execution.stderr}
                    </pre>
                  </div>
                )}
              </>
            )}

            {selectedRequest.test_suite && (
              <div>
                <strong>Test Cases ({selectedRequest.test_suite.passed_test_cases}/{selectedRequest.test_suite.total_test_cases} Passed):</strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
                  {selectedRequest.test_suite.test_cases?.map((tc, idx) => (
                    <div key={tc.id} style={{ padding: '0.5rem', background: '#0f172a', borderRadius: 'var(--radius-sm)' }}>
                      <div>#{idx + 1} - Status: <span className="badge badge-info">{tc.status}</span></div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Actual: {tc.actual_output}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
