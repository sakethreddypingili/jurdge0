import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Eye, RefreshCw, X, CheckCircle2, XCircle, AlertTriangle, Clock } from 'lucide-react';
import { api } from '../api';

export default function SubmissionHistory({ user, onRequireAuth }) {
  const [submissions, setSubmissions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total_pages: 1, total_items: 0 });
  const [loading, setLoading] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    if (user) {
      loadSubmissions(1);
    }
  }, [user]);

  async function loadSubmissions(page = 1) {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getSubmissions({ page, limit: 10 });
      setSubmissions(res.submissions || []);
      setPagination(res.pagination || { page: 1, limit: 10, total_pages: 1, total_items: 0 });
    } catch (err) {
      console.error('Failed to load submissions:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleViewDetails(id) {
    setModalLoading(true);
    setSelectedSubmission(null);
    try {
      const res = await api.getSubmission(id);
      setSelectedSubmission(res.submission);
    } catch (err) {
      console.error('Failed to get submission detail:', err);
    } finally {
      setModalLoading(false);
    }
  }

  if (!user) {
    return (
      <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '10px' }}>Authentication Required</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '14px' }}>
          Please sign in or create an account to view and manage your submission history.
        </p>
        <button className="btn btn-primary" onClick={onRequireAuth}>
          Sign In / Register
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="glass-panel" style={{ padding: '24px' }}>
        {/* Header & Controls */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Submission History</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
              All code executions recorded and persisted in PostgreSQL
            </p>
          </div>

          <button
            className="btn btn-secondary"
            style={{ padding: '8px 14px', fontSize: '13px' }}
            onClick={() => loadSubmissions(pagination.page)}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Submissions Table */}
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Submission ID</th>
                <th>Language</th>
                <th>Status</th>
                <th>Runtime</th>
                <th>Memory</th>
                <th>Submitted At</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    Loading submissions...
                  </td>
                </tr>
              ) : submissions.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No submissions found. Run some code in the Playground!
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr key={sub.id}>
                    <td style={{ fontFamily: 'var(--code-font)', fontSize: '13px', color: 'var(--accent)' }}>
                      {sub.id.substring(0, 8)}...
                    </td>
                    <td>{sub.language_name}</td>
                    <td>
                      <span className={`badge ${
                        sub.status_id === 3 ? 'badge-success' :
                        sub.status_id === 6 ? 'badge-danger' :
                        sub.status_id === 5 ? 'badge-warning' : 'badge-danger'
                      }`}>
                        {sub.status_id === 3 && <CheckCircle2 size={12} />}
                        {sub.status_id === 6 && <XCircle size={12} />}
                        {sub.status_id === 5 && <AlertTriangle size={12} />}
                        {sub.status_description}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--code-font)', fontSize: '13px' }}>
                      {sub.execution_time ? `${sub.execution_time}s` : '—'}
                    </td>
                    <td style={{ fontFamily: 'var(--code-font)', fontSize: '13px' }}>
                      {sub.memory_used ? `${Math.round(sub.memory_used)} KB` : '—'}
                    </td>
                    <td style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {new Date(sub.created_at).toLocaleString()}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                        onClick={() => handleViewDetails(sub.id)}
                      >
                        <Eye size={13} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Server-Side Pagination Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '20px',
          paddingTop: '16px',
          borderTop: '1px solid var(--border-color)',
          fontSize: '13px',
          color: 'var(--text-muted)'
        }}>
          <div>
            Showing Page <strong style={{ color: 'var(--text-main)' }}>{pagination.page}</strong> of <strong style={{ color: 'var(--text-main)' }}>{pagination.total_pages}</strong> ({pagination.total_items} total)
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: '13px' }}
              disabled={pagination.page <= 1 || loading}
              onClick={() => loadSubmissions(pagination.page - 1)}
            >
              <ChevronLeft size={15} />
              Previous
            </button>
            <button
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: '13px' }}
              disabled={pagination.page >= pagination.total_pages || loading}
              onClick={() => loadSubmissions(pagination.page + 1)}
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Submission Detail Modal */}
      {(selectedSubmission || modalLoading) && (
        <div className="modal-backdrop" onClick={() => setSelectedSubmission(null)}>
          <div className="modal-card" style={{ maxWidth: '750px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '18px 24px',
              borderBottom: '1px solid var(--border-color)'
            }}>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 700 }}>
                  Submission Inspector
                </h3>
                {selectedSubmission && (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--code-font)', marginTop: '2px' }}>
                    ID: {selectedSubmission.id}
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedSubmission(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {selectedSubmission && (
              <div style={{ padding: '24px', maxHeight: '75vh', overflowY: 'auto' }}>
                {/* Meta stats */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }}>
                  <div className="glass-panel-subtle" style={{ padding: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Status</div>
                    <div style={{ fontWeight: 600, color: selectedSubmission.status_id === 3 ? '#34d399' : '#f87171', marginTop: '2px' }}>
                      {selectedSubmission.status_description}
                    </div>
                  </div>
                  <div className="glass-panel-subtle" style={{ padding: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Language</div>
                    <div style={{ fontWeight: 600, marginTop: '2px' }}>{selectedSubmission.language_name}</div>
                  </div>
                  <div className="glass-panel-subtle" style={{ padding: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Time</div>
                    <div style={{ fontWeight: 600, color: 'var(--accent)', marginTop: '2px' }}>{selectedSubmission.execution_time ? `${selectedSubmission.execution_time}s` : '—'}</div>
                  </div>
                  <div className="glass-panel-subtle" style={{ padding: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Memory</div>
                    <div style={{ fontWeight: 600, color: 'var(--accent)', marginTop: '2px' }}>{selectedSubmission.memory_used ? `${Math.round(selectedSubmission.memory_used)} KB` : '—'}</div>
                  </div>
                </div>

                {/* Source Code */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                    Submitted Source Code:
                  </label>
                  <pre style={{
                    background: '#070a12',
                    padding: '14px',
                    borderRadius: '8px',
                    fontFamily: 'var(--code-font)',
                    fontSize: '13px',
                    border: '1px solid var(--border-color)',
                    maxHeight: '200px',
                    overflow: 'auto',
                    color: '#38bdf8'
                  }}>
                    {selectedSubmission.source_code}
                  </pre>
                </div>

                {/* Stdin if present */}
                {selectedSubmission.stdin && (
                  <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                      Standard Input (stdin):
                    </label>
                    <pre style={{
                      background: '#070a12',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      fontFamily: 'var(--code-font)',
                      fontSize: '13px',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-main)'
                    }}>
                      {selectedSubmission.stdin}
                    </pre>
                  </div>
                )}

                {/* Output (stdout, stderr, compile) */}
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                    Output & Execution Logs:
                  </label>
                  <div style={{
                    background: '#070a12',
                    padding: '14px',
                    borderRadius: '8px',
                    fontFamily: 'var(--code-font)',
                    fontSize: '13px',
                    border: '1px solid var(--border-color)',
                    maxHeight: '220px',
                    overflow: 'auto'
                  }}>
                    {selectedSubmission.stdout && (
                      <div style={{ marginBottom: '10px' }}>
                        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>[stdout]</div>
                        <pre style={{ color: '#38bdf8', margin: 0 }}>{selectedSubmission.stdout}</pre>
                      </div>
                    )}
                    {selectedSubmission.stderr && (
                      <div style={{ marginBottom: '10px' }}>
                        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>[stderr]</div>
                        <pre style={{ color: '#f87171', margin: 0 }}>{selectedSubmission.stderr}</pre>
                      </div>
                    )}
                    {selectedSubmission.compile_output && (
                      <div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>[compile output]</div>
                        <pre style={{ color: '#fbbf24', margin: 0 }}>{selectedSubmission.compile_output}</pre>
                      </div>
                    )}
                    {!selectedSubmission.stdout && !selectedSubmission.stderr && !selectedSubmission.compile_output && (
                      <span style={{ color: '#475569' }}>[No output generated]</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
