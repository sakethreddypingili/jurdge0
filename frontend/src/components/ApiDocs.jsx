import React, { useState } from 'react';
import { 
  BookOpen, 
  Terminal, 
  Check, 
  Copy, 
  ExternalLink, 
  Layers, 
  Boxes, 
  Key, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  Lock, 
  Zap, 
  Server, 
  RefreshCw, 
  Database, 
  ArrowRight, 
  FileJson, 
  Activity, 
  Webhook, 
  FileCode, 
  Sliders, 
  Sparkles, 
  AlertTriangle, 
  Play
} from 'lucide-react';

export default function ApiDocs({ user }) {
  const [activeLangTabs, setActiveLangTabs] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  // Interactive Playground state in Docs
  const [interactiveEndpoint, setInteractiveEndpoint] = useState('executions-create');
  const [interactiveApiKey, setInteractiveApiKey] = useState('');
  const [interactiveBody, setInteractiveBody] = useState(`{
  "language_id": 71,
  "source_code": "name = input().strip()\\nprint(f'Hello from Judge0 Cloud, {name}!')",
  "stdin": "Judge0 Developer"
}`);
  const [interactiveResponse, setInteractiveResponse] = useState(null);
  const [interactiveLoading, setInteractiveLoading] = useState(false);

  const baseUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/v1` : 'http://129.225.66.130/api/v1';

  const copyText = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getLangTab = (sectionId) => activeLangTabs[sectionId] || 'curl';
  const setLangTab = (sectionId, lang) => {
    setActiveLangTabs(prev => ({ ...prev, [sectionId]: lang }));
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Run interactive test
  const runInteractiveTest = async () => {
    setInteractiveLoading(true);
    setInteractiveResponse(null);
    try {
      let endpointPath = '/executions';
      if (interactiveEndpoint === 'test-suites-create') endpointPath = '/test-suites';
      if (interactiveEndpoint === 'batches-create') endpointPath = '/batches';

      let parsed = {};
      try {
        parsed = JSON.parse(interactiveBody);
      } catch (e) {
        throw new Error('Invalid JSON request body: ' + e.message);
      }

      const headers = { 'Content-Type': 'application/json' };
      if (interactiveApiKey.trim()) {
        headers['Authorization'] = `Bearer ${interactiveApiKey.trim()}`;
      } else {
        const token = localStorage.getItem('token');
        if (token) headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${baseUrl}${endpointPath}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(parsed)
      });

      const data = await res.json();
      setInteractiveResponse({
        status: res.status,
        statusText: res.statusText,
        data
      });
    } catch (err) {
      setInteractiveResponse({
        status: 400,
        statusText: 'Client Error',
        data: { success: false, error: { message: err.message } }
      });
    } finally {
      setInteractiveLoading(false);
    }
  };

  const SECTIONS_NAV = [
    { id: 'sec-overview', label: '1. Overview' },
    { id: 'sec-quickstart', label: '2. 5-Min Quickstart' },
    { id: 'sec-auth', label: '3. Auth & Keys' },
    { id: 'sec-single-exec', label: '4. Single Execution' },
    { id: 'sec-test-suites', label: '5. Test Suites' },
    { id: 'sec-batches', label: '6. High-Density Batches' },
    { id: 'sec-async', label: '7. Async & Polling' },
    { id: 'sec-requests', label: '8. Lineage & History' },
    { id: 'sec-webhooks', label: '9. Webhooks & HMAC' },
    { id: 'sec-languages', label: '10. Languages' },
    { id: 'sec-analytics', label: '11. Analytics' },
    { id: 'sec-limits', label: '12. Limits & Quotas' },
    { id: 'sec-errors', label: '13. Errors' },
    { id: 'sec-all-routes', label: '14. Complete API Directory' },
    { id: 'sec-try-it', label: '15. Interactive Sandbox' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '1100px', margin: '0 auto', width: '100%', paddingBottom: '5rem' }}>
      
      {/* ------------------------------------------------------------- */}
      {/* 1. HERO HEADER BANNER & OPENAPI LINK */}
      {/* ------------------------------------------------------------- */}
      <div className="glass-panel" style={{ padding: '2.5rem', background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.85), rgba(15, 23, 42, 0.98))', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.85rem', borderRadius: '9999px', background: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '1rem', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
              <Sparkles size={14} /> Developer Technical Manual & Specification
            </div>
            <h1 style={{ fontSize: '2.25rem', fontWeight: 900, color: 'white', margin: 0, letterSpacing: '-0.025em', lineHeight: 1.2 }}>
              Judge0 Cloud API Documentation
            </h1>
            <p style={{ fontSize: '1.05rem', color: '#94a3b8', marginTop: '0.75rem', marginBottom: '1.25rem', maxWidth: '750px', lineHeight: 1.6 }}>
              A complete, continuous technical reference guide for developers. Run code snippets, evaluate multi-case autograders, execute high-density batches at 13,000+ test cases/sec, and subscribe to secure webhooks.
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#090d16', padding: '0.5rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border)', fontFamily: 'monospace', fontSize: '0.85rem', color: '#38bdf8' }}>
                <Server size={14} color="#94a3b8" />
                <span>Base URL: <strong>{baseUrl}</strong></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#34d399', fontSize: '0.85rem', fontWeight: 600 }}>
                <CheckCircle2 size={16} /> All Services Operational (Linux cgroups sandbox)
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <a
              href="/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
              style={{ fontSize: '0.875rem', padding: '0.6rem 1.1rem', gap: '0.5rem', textDecoration: 'none', display: 'flex', alignItems: 'center' }}
            >
              <FileJson size={16} />
              OpenAPI 3.0 JSON
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* STICKY QUICK JUMP PILL NAV (NO SIDEBAR, FULL-WIDTH CONTINUOUS) */}
      {/* ------------------------------------------------------------- */}
      <div style={{ 
        position: 'sticky', 
        top: '1rem', 
        zIndex: 40, 
        background: 'rgba(15, 23, 42, 0.92)', 
        backdropFilter: 'blur(12px)', 
        padding: '0.75rem 1rem', 
        borderRadius: '12px', 
        border: '1px solid rgba(255,255,255,0.1)', 
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        overflowX: 'auto',
        whiteSpace: 'nowrap'
      }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginRight: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Layers size={14} /> Quick Jump:
        </span>
        {SECTIONS_NAV.map((s) => (
          <button
            key={s.id}
            onClick={() => scrollToSection(s.id)}
            style={{
              padding: '0.4rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.06)',
              background: 'rgba(30, 41, 59, 0.6)',
              color: '#e2e8f0',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#38bdf8'; e.currentTarget.style.color = '#090d16'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(30, 41, 59, 0.6)'; e.currentTarget.style.color = '#e2e8f0'; }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 1: OVERVIEW & ARCHITECTURE */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-overview" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
            <BookOpen size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>1. Platform Overview & Execution Architecture</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>How code is securely isolated and processed</p>
          </div>
        </div>

        <p style={{ fontSize: '1rem', color: '#cbd5e1', lineHeight: 1.7, margin: 0 }}>
          <strong>Judge0 Cloud</strong> is an industrial-grade code execution engine designed for competitive programming platforms, automated grading systems, coding interview software, and interactive playgrounds. 
          When your application submits code to Judge0 Cloud, it is placed into a Linux container sandbox managed via <code>cgroup v1</code> and <code>isolate</code> with zero root filesystem persistence, restricted memory limits, no external internet access, and strict CPU quotas.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
          <div style={{ padding: '1.25rem', background: '#090d16', borderRadius: '10px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#38bdf8', fontWeight: 700, marginBottom: '0.5rem' }}>
              <ShieldCheck size={18} /> cgroup Sandbox Isolation
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
              Programs run inside kernel-level sandboxes. Process table, network stack, and temporary disk allocations are wiped cleanly upon exit.
            </p>
          </div>

          <div style={{ padding: '1.25rem', background: '#090d16', borderRadius: '10px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#34d399', fontWeight: 700, marginBottom: '0.5rem' }}>
              <Zap size={18} /> High-Density Parallelism
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
              Batch APIs evaluate hundreds of submissions across parallel worker processes, achieving throughput over 13,000+ test cases per second.
            </p>
          </div>

          <div style={{ padding: '1.25rem', background: '#090d16', borderRadius: '10px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#a78bfa', fontWeight: 700, marginBottom: '0.5rem' }}>
              <Database size={18} /> 24-Hour Raw Log Policy
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
              Raw execution stdout/stderr is retained for 24 hours for security audits and debugging, after which metadata is rolled into aggregated analytics.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 2: 5-MINUTE QUICKSTART */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-quickstart" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(52, 211, 153, 0.15)', color: '#34d399' }}>
            <Clock size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>2. 5-Minute Quickstart Tutorial</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Make your first authenticated code execution request in under 5 minutes</p>
          </div>
        </div>

        <p style={{ fontSize: '0.95rem', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
          Follow these 3 simple steps to integrate Judge0 Cloud into your code:
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#38bdf8', color: '#090d16', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', flexShrink: 0 }}>1</div>
            <div>
              <h4 style={{ margin: '0 0 0.25rem 0', color: 'white', fontSize: '1rem' }}>Obtain an API Key</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Navigate to the <strong>API & Keys</strong> tab on the platform header, click <strong>Create New Key</strong>, select your desired scopes (e.g. <code>executions:create</code>), and copy your generated <code>jc_live_...</code> or <code>jc_test_...</code> token.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#38bdf8', color: '#090d16', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', flexShrink: 0 }}>2</div>
            <div style={{ width: '100%' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: 'white', fontSize: '1rem' }}>Send a POST Request to /api/v1/executions</h4>
              <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Choose your programming language below to see the exact code to execute a Python 3 script:
              </p>

              {/* Code Snippet Box */}
              <div style={{ background: '#090d16', borderRadius: '10px', border: '1px solid var(--border)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 1rem', background: '#0f172a', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {['curl', 'js', 'python'].map(l => (
                      <button
                        key={l}
                        onClick={() => setLangTab('quickstart', l)}
                        style={{
                          background: getLangTab('quickstart') === l ? '#38bdf8' : 'transparent',
                          color: getLangTab('quickstart') === l ? '#090d16' : '#94a3b8',
                          border: 'none',
                          padding: '0.3rem 0.75rem',
                          borderRadius: '6px',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          cursor: 'pointer'
                        }}
                      >
                        {l.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      const text = getLangTab('quickstart') === 'curl' 
                        ? `curl -X POST ${baseUrl}/executions \\\n  -H "Authorization: Bearer jc_live_YOUR_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "language_id": 71,\n    "source_code": "name = input().strip()\\nprint(f\\"Hello, {name}!\\")",\n    "stdin": "Judge0"\n  }'`
                        : getLangTab('quickstart') === 'js'
                        ? `const res = await fetch('${baseUrl}/executions', {\n  method: 'POST',\n  headers: {\n    'Authorization': 'Bearer jc_live_YOUR_KEY',\n    'Content-Type': 'application/json'\n  },\n  body: JSON.stringify({\n    language_id: 71,\n    source_code: "name = input().strip()\\nprint(f'Hello, {name}!')",\n    stdin: "Judge0"\n  })\n});\nconst data = await res.json();\nconsole.log(data.data.stdout); // "Hello, Judge0!\\n"`
                        : `import requests\n\nres = requests.post(\n    '${baseUrl}/executions',\n    headers={\n        'Authorization': 'Bearer jc_live_YOUR_KEY',\n        'Content-Type': 'application/json'\n    },\n    json={\n        'language_id': 71,\n        'source_code': 'name = input().strip()\\nprint(f"Hello, {name}!")',\n        'stdin': 'Judge0'\n    }\n)\nprint(res.json()['data']['stdout'])`;
                      copyText('quickstart', text);
                    }}
                    className="btn btn-secondary"
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem', gap: '0.35rem' }}
                  >
                    {copiedId === 'quickstart' ? <Check size={12} color="#34d399" /> : <Copy size={12} />}
                    {copiedId === 'quickstart' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre style={{ margin: 0, padding: '1rem', fontSize: '0.85rem', color: '#f8fafc', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.5 }}>
                  {getLangTab('quickstart') === 'curl' && `curl -X POST ${baseUrl}/executions \\
  -H "Authorization: Bearer jc_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "language_id": 71,
    "source_code": "name = input().strip()\\nprint(f\\"Hello, {name}!\\")",
    "stdin": "Judge0"
  }'`}
                  {getLangTab('quickstart') === 'js' && `const res = await fetch('${baseUrl}/executions', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer jc_live_YOUR_KEY',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    language_id: 71,
    source_code: "name = input().strip()\\nprint(f'Hello, {name}!')",
    stdin: "Judge0"
  })
});
const data = await res.json();
console.log(data.data.stdout); // "Hello, Judge0!\\n"`}
                  {getLangTab('quickstart') === 'python' && `import requests

res = requests.post(
    '${baseUrl}/executions',
    headers={
        'Authorization': 'Bearer jc_live_YOUR_KEY',
        'Content-Type': 'application/json'
    },
    json={
        'language_id': 71,
        'source_code': 'name = input().strip()\\nprint(f"Hello, {name}!")',
        'stdin': 'Judge0'
    }
)
print(res.json()['data']['stdout'])`}
                </pre>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#38bdf8', color: '#090d16', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', flexShrink: 0 }}>3</div>
            <div style={{ width: '100%' }}>
              <h4 style={{ margin: '0 0 0.25rem 0', color: 'white', fontSize: '1rem' }}>Read the Synchronous Response</h4>
              <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                The server returns an instant JSON response with exit codes, resource timing, and terminal outputs:
              </p>
              <div style={{ background: '#090d16', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                <pre style={{ margin: 0, fontSize: '0.825rem', color: '#34d399', fontFamily: 'monospace', lineHeight: 1.5 }}>
{`{
  "success": true,
  "data": {
    "id": "exec_01HQ8A9Z...",
    "status": "COMPLETED",
    "exit_code": 0,
    "stdout": "Hello, Judge0!\\n",
    "stderr": null,
    "execution_time_ms": 28.4,
    "memory_kb": 8420,
    "created_at": "2026-08-26T01:05:00Z"
  }
}`}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 3: AUTHENTICATION & HEADERS */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-auth" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
            <Key size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>3. Authentication & Request Headers</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Bearer tokens, prefix environments, and scopes</p>
          </div>
        </div>

        <p style={{ fontSize: '0.95rem', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
          All requests to Judge0 Cloud protected endpoints must include an <code>Authorization</code> HTTP header containing your API key or active JWT session token.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
          <div style={{ padding: '1.25rem', background: '#090d16', borderRadius: '10px', border: '1px solid var(--border)' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', color: '#38bdf8', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <ShieldCheck size={16} /> Live Environment (<code>jc_live_...</code>)
            </h4>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Use in production backends. Requests are tracked against your organization's live quota, full telemetry is preserved, and webhooks are triggered.
            </p>
          </div>

          <div style={{ padding: '1.25rem', background: '#090d16', borderRadius: '10px', border: '1px solid var(--border)' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', color: '#f59e0b', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Lock size={16} /> Test Environment (<code>jc_test_...</code>)
            </h4>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Use for staging and local development. Executes code in identical isolation sandboxes with mock analytics attribution.
            </p>
          </div>
        </div>

        <div>
          <h4 style={{ margin: '0 0 0.75rem 0', color: 'white', fontSize: '1rem' }}>Required HTTP Headers</h4>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem' }}>Header</th>
                  <th style={{ padding: '0.75rem' }}>Type</th>
                  <th style={{ padding: '0.75rem' }}>Description & Example</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8' }}>Authorization</td>
                  <td style={{ padding: '0.75rem', color: '#94a3b8' }}>String</td>
                  <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>Bearer authentication: <code>Bearer jc_live_9f83a...</code></td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8' }}>Content-Type</td>
                  <td style={{ padding: '0.75rem', color: '#94a3b8' }}>String</td>
                  <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>Must be <code>application/json</code> for all POST / PATCH requests</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8' }}>X-Idempotency-Key</td>
                  <td style={{ padding: '0.75rem', color: '#94a3b8' }}>UUID (Optional)</td>
                  <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>Unique client identifier to prevent duplicate executions on network retries</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 4: SINGLE EXECUTION */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-single-exec" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
            <Terminal size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>4. Single Code Executions</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Execute standalone programs with custom stdin, arguments, and resource limits</p>
          </div>
        </div>

        {/* POST /executions Endpoint */}
        <div style={{ background: '#090d16', borderRadius: '12px', border: '1px solid var(--border)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', background: '#38bdf8', color: '#090d16', fontWeight: 800, fontSize: '0.8rem' }}>POST</span>
            <span style={{ fontFamily: 'monospace', fontSize: '1.1rem', color: 'white', fontWeight: 700 }}>/api/v1/executions</span>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', marginLeft: 'auto' }}>Scope: <code>executions:create</code></span>
          </div>

          <p style={{ fontSize: '0.9rem', color: '#cbd5e1', margin: 0 }}>
            Submits a source code snippet to be compiled and executed inside a sterile Linux sandbox. Defaults to synchronous execution (returns result immediately).
          </p>

          <h4 style={{ margin: '0', color: 'white', fontSize: '0.95rem' }}>Request Body Parameters</h4>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.825rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.5rem' }}>Field</th>
                  <th style={{ padding: '0.5rem' }}>Type</th>
                  <th style={{ padding: '0.5rem' }}>Required</th>
                  <th style={{ padding: '0.5rem' }}>Default</th>
                  <th style={{ padding: '0.5rem' }}>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.5rem', fontFamily: 'monospace', color: '#38bdf8' }}>language_id</td>
                  <td style={{ padding: '0.5rem', color: '#94a3b8' }}>Integer</td>
                  <td style={{ padding: '0.5rem', color: '#f43f5e', fontWeight: 700 }}>Yes</td>
                  <td style={{ padding: '0.5rem' }}>—</td>
                  <td style={{ padding: '0.5rem', color: '#cbd5e1' }}>Language ID (71: Python 3, 54: C++17, 63: JavaScript/Node, 62: Java)</td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.5rem', fontFamily: 'monospace', color: '#38bdf8' }}>source_code</td>
                  <td style={{ padding: '0.5rem', color: '#94a3b8' }}>String</td>
                  <td style={{ padding: '0.5rem', color: '#f43f5e', fontWeight: 700 }}>Yes</td>
                  <td style={{ padding: '0.5rem' }}>—</td>
                  <td style={{ padding: '0.5rem', color: '#cbd5e1' }}>Raw program source code string or Base64 encoded payload</td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.5rem', fontFamily: 'monospace', color: '#38bdf8' }}>stdin</td>
                  <td style={{ padding: '0.5rem', color: '#94a3b8' }}>String</td>
                  <td style={{ padding: '0.5rem', color: '#64748b' }}>No</td>
                  <td style={{ padding: '0.5rem' }}>""</td>
                  <td style={{ padding: '0.5rem', color: '#cbd5e1' }}>Standard input stream passed to the running process</td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.5rem', fontFamily: 'monospace', color: '#38bdf8' }}>expected_output</td>
                  <td style={{ padding: '0.5rem', color: '#94a3b8' }}>String</td>
                  <td style={{ padding: '0.5rem', color: '#64748b' }}>No</td>
                  <td style={{ padding: '0.5rem' }}>null</td>
                  <td style={{ padding: '0.5rem', color: '#cbd5e1' }}>Expected stdout. If provided, status evaluates to <code>ACCEPTED</code> or <code>WRONG_ANSWER</code></td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.5rem', fontFamily: 'monospace', color: '#38bdf8' }}>cpu_time_limit</td>
                  <td style={{ padding: '0.5rem', color: '#94a3b8' }}>Float</td>
                  <td style={{ padding: '0.5rem', color: '#64748b' }}>No</td>
                  <td style={{ padding: '0.5rem' }}>5.0</td>
                  <td style={{ padding: '0.5rem', color: '#cbd5e1' }}>Max CPU seconds allowed before Time Limit Exceeded (0.1 to 15.0)</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.5rem', fontFamily: 'monospace', color: '#38bdf8' }}>is_async</td>
                  <td style={{ padding: '0.5rem', color: '#94a3b8' }}>Boolean</td>
                  <td style={{ padding: '0.5rem', color: '#64748b' }}>No</td>
                  <td style={{ padding: '0.5rem' }}>false</td>
                  <td style={{ padding: '0.5rem', color: '#cbd5e1' }}>If true, queues request and returns token 202 immediately for background polling</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Code Tabs */}
          <div style={{ borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 1rem', background: '#0f172a' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {['curl', 'js', 'python'].map(l => (
                  <button
                    key={l}
                    onClick={() => setLangTab('exec', l)}
                    style={{
                      background: getLangTab('exec') === l ? '#38bdf8' : 'transparent',
                      color: getLangTab('exec') === l ? '#090d16' : '#94a3b8',
                      border: 'none',
                      padding: '0.3rem 0.75rem',
                      borderRadius: '6px',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      cursor: 'pointer'
                    }}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  const text = getLangTab('exec') === 'curl' 
                    ? `curl -X POST ${baseUrl}/executions \\\n  -H "Authorization: Bearer jc_live_YOUR_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "language_id": 54,\n    "source_code": "#include <iostream>\\nint main() { int a, b; if (std::cin >> a >> b) std::cout << (a + b) << std::endl; return 0; }",\n    "stdin": "10 25",\n    "expected_output": "35\\n"\n  }'`
                    : getLangTab('exec') === 'js'
                    ? `const response = await fetch('${baseUrl}/executions', {\n  method: 'POST',\n  headers: {\n    'Authorization': 'Bearer jc_live_YOUR_KEY',\n    'Content-Type': 'application/json'\n  },\n  body: JSON.stringify({\n    language_id: 54,\n    source_code: '#include <iostream>\\nint main() { int a, b; if (std::cin >> a >> b) std::cout << (a + b) << std::endl; return 0; }',\n    stdin: '10 25',\n    expected_output: '35\\n'\n  })\n});\nconst result = await response.json();`
                    : `import requests\n\nres = requests.post(\n    '${baseUrl}/executions',\n    headers={'Authorization': 'Bearer jc_live_YOUR_KEY'},\n    json={\n        'language_id': 54,\n        'source_code': '#include <iostream>\\nint main() { int a, b; if (std::cin >> a >> b) std::cout << (a + b) << std::endl; return 0; }',\n        'stdin': '10 25',\n        'expected_output': '35\\n'\n    }\n)\nprint(res.json())`;
                  copyText('exec-code', text);
                }}
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem', gap: '0.35rem' }}
              >
                {copiedId === 'exec-code' ? <Check size={12} color="#34d399" /> : <Copy size={12} />}
                {copiedId === 'exec-code' ? 'Copied' : 'Copy Code'}
              </button>
            </div>
            <pre style={{ margin: 0, padding: '1rem', fontSize: '0.85rem', color: '#f8fafc', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.5, background: '#05070d' }}>
              {getLangTab('exec') === 'curl' && `curl -X POST ${baseUrl}/executions \\
  -H "Authorization: Bearer jc_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "language_id": 54,
    "source_code": "#include <iostream>\\nint main() { int a, b; if (std::cin >> a >> b) std::cout << (a + b) << std::endl; return 0; }",
    "stdin": "10 25",
    "expected_output": "35\\n"
  }'`}
              {getLangTab('exec') === 'js' && `const response = await fetch('${baseUrl}/executions', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer jc_live_YOUR_KEY',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    language_id: 54,
    source_code: '#include <iostream>\\nint main() { int a, b; if (std::cin >> a >> b) std::cout << (a + b) << std::endl; return 0; }',
    stdin: '10 25',
    expected_output: '35\\n'
  })
});
const result = await response.json();`}
              {getLangTab('exec') === 'python' && `import requests

res = requests.post(
    '${baseUrl}/executions',
    headers={'Authorization': 'Bearer jc_live_YOUR_KEY'},
    json={
        'language_id': 54,
        'source_code': '#include <iostream>\\nint main() { int a, b; if (std::cin >> a >> b) std::cout << (a + b) << std::endl; return 0; }',
        'stdin': '10 25',
        'expected_output': '35\\n'
    }
)
print(res.json())`}
            </pre>
          </div>
        </div>

        {/* Additional Execution Routes */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#090d16', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: '#34d399', color: '#090d16', fontWeight: 800, fontSize: '0.75rem' }}>GET</span>
              <span style={{ fontFamily: 'monospace', fontSize: '0.9rem', color: 'white', fontWeight: 600 }}>/api/v1/executions/:id</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Retrieves status, logs, timing, and memory stats for an existing execution ID.</p>
          </div>

          <div style={{ background: '#090d16', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: '#38bdf8', color: '#090d16', fontWeight: 800, fontSize: '0.75rem' }}>POST</span>
              <span style={{ fontFamily: 'monospace', fontSize: '0.9rem', color: 'white', fontWeight: 600 }}>/api/v1/executions/:id/retry</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Re-runs an execution with identical code and inputs under a fresh sandbox container.</p>
          </div>

          <div style={{ background: '#090d16', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: '#f43f5e', color: 'white', fontWeight: 800, fontSize: '0.75rem' }}>POST</span>
              <span style={{ fontFamily: 'monospace', fontSize: '0.9rem', color: 'white', fontWeight: 600 }}>/api/v1/executions/:id/cancel</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Immediately sends SIGKILL to a running or queued asynchronous execution job.</p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 5: TEST SUITES (LEETCODE MODEL) */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-test-suites" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(168, 85, 247, 0.15)', color: '#a855f7' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>5. Test Suites (LeetCode / Autograder Model)</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Evaluate a single program against multiple test cases in a single payload</p>
          </div>
        </div>

        <p style={{ fontSize: '0.95rem', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
          Instead of sending 20 separate execution requests to grade a submission, the <strong>Test Suites API</strong> compiles the program once and runs it against all provided test cases with itemized pass/fail results, total score calculation, and aggregate timings.
        </p>

        {/* POST /test-suites Endpoint Box */}
        <div style={{ background: '#090d16', borderRadius: '12px', border: '1px solid var(--border)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', background: '#38bdf8', color: '#090d16', fontWeight: 800, fontSize: '0.8rem' }}>POST</span>
            <span style={{ fontFamily: 'monospace', fontSize: '1.1rem', color: 'white', fontWeight: 700 }}>/api/v1/test-suites</span>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', marginLeft: 'auto' }}>Scope: <code>test_suites:create</code></span>
          </div>

          <div style={{ borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 1rem', background: '#0f172a' }}>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>Example Test Suite Request (cURL)</span>
              <button
                onClick={() => {
                  const text = `curl -X POST ${baseUrl}/test-suites \\\n  -H "Authorization: Bearer jc_live_YOUR_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "language_id": 71,\n    "source_code": "def solve():\\n    n = int(input())\\n    print(n * 2)\\nsolve()",\n    "test_cases": [\n      { "stdin": "5", "expected_output": "10\\n", "weight": 50 },\n      { "stdin": "12", "expected_output": "24\\n", "weight": 50 }\n    ]\n  }'`;
                  copyText('suite-code', text);
                }}
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem', gap: '0.35rem' }}
              >
                {copiedId === 'suite-code' ? <Check size={12} color="#34d399" /> : <Copy size={12} />}
                {copiedId === 'suite-code' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre style={{ margin: 0, padding: '1rem', fontSize: '0.85rem', color: '#f8fafc', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.5, background: '#05070d' }}>
{`curl -X POST ${baseUrl}/test-suites \\
  -H "Authorization: Bearer jc_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "language_id": 71,
    "source_code": "def solve():\\n    n = int(input())\\n    print(n * 2)\\nsolve()",
    "test_cases": [
      { "stdin": "5", "expected_output": "10\\n", "weight": 50 },
      { "stdin": "12", "expected_output": "24\\n", "weight": 50 }
    ]
  }'`}
            </pre>
          </div>

          <h4 style={{ margin: '0', color: 'white', fontSize: '0.95rem' }}>Response Payload (201 Created)</h4>
          <div style={{ background: '#05070d', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <pre style={{ margin: 0, fontSize: '0.825rem', color: '#34d399', fontFamily: 'monospace', lineHeight: 1.5 }}>
{`{
  "success": true,
  "data": {
    "id": "ts_01HQ8B1K...",
    "status": "COMPLETED",
    "passed_count": 2,
    "total_count": 2,
    "score": 100.0,
    "total_time_ms": 52.1,
    "peak_memory_kb": 8940,
    "results": [
      { "index": 0, "status": "ACCEPTED", "stdout": "10\\n", "time_ms": 25.2, "passed": true },
      { "index": 1, "status": "ACCEPTED", "stdout": "24\\n", "time_ms": 26.9, "passed": true }
    ]
  }
}`}
            </pre>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 6: HIGH-DENSITY BATCHES */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-batches" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(236, 72, 153, 0.15)', color: '#ec4899' }}>
            <Boxes size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>6. High-Density Batch Processing (100+ Cohorts)</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Submit 100+ independent programs in a single payload, scaling to 13,000+ test cases/sec</p>
          </div>
        </div>

        <div style={{ padding: '1rem 1.25rem', background: 'rgba(236, 72, 153, 0.1)', border: '1px solid rgba(236, 72, 153, 0.25)', borderRadius: '10px', color: '#fbcfe8', fontSize: '0.9rem', lineHeight: 1.6 }}>
          ⚡ <strong>Live VM Benchmark Capacity:</strong> In verified load testing on this Oracle Cloud instance, 10 parallel batch requests containing 100 submissions each executed 25,000 test cases in 1.91 seconds (13,116 test cases/second) with zero memory leaks.
        </div>

        <div style={{ background: '#090d16', borderRadius: '12px', border: '1px solid var(--border)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', background: '#38bdf8', color: '#090d16', fontWeight: 800, fontSize: '0.8rem' }}>POST</span>
            <span style={{ fontFamily: 'monospace', fontSize: '1.1rem', color: 'white', fontWeight: 700 }}>/api/v1/batches</span>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', marginLeft: 'auto' }}>Scope: <code>batches:create</code></span>
          </div>

          <pre style={{ margin: 0, padding: '1rem', fontSize: '0.85rem', color: '#f8fafc', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.5, background: '#05070d', borderRadius: '8px', border: '1px solid var(--border)' }}>
{`curl -X POST ${baseUrl}/batches \\
  -H "Authorization: Bearer jc_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "items": [
      {
        "language_id": 71,
        "source_code": "print(1)",
        "test_cases": [{ "stdin": "", "expected_output": "1\\n" }]
      },
      {
        "language_id": 63,
        "source_code": "console.log(2);",
        "test_cases": [{ "stdin": "", "expected_output": "2\\n" }]
      }
    ]
  }'`}
          </pre>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
            <div style={{ padding: '0.75rem', background: '#05070d', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '0.8rem' }}>
              <span style={{ color: '#34d399', fontWeight: 700 }}>GET /api/v1/batches/:id</span> — Inspect overall batch status & summary
            </div>
            <div style={{ padding: '0.75rem', background: '#05070d', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '0.8rem' }}>
              <span style={{ color: '#34d399', fontWeight: 700 }}>GET /api/v1/batches/:id/items</span> — Retrieve all individual item outcomes
            </div>
            <div style={{ padding: '0.75rem', background: '#05070d', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '0.8rem' }}>
              <span style={{ color: '#34d399', fontWeight: 700 }}>GET /api/v1/batches/:id/progress</span> — Real-time completed vs remaining counts
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 7: ASYNCHRONOUS POLLING & STATUS LIFECYCLE */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-async" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}>
            <RefreshCw size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>7. Synchronous vs Asynchronous Polling</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>How to handle long-running programs and queue processing</p>
          </div>
        </div>

        <p style={{ fontSize: '0.95rem', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
          When executing large batch jobs or programs that take up to 15 seconds, set <code>"is_async": true</code> in your request payload. 
          The API will instantly respond with <code>202 Accepted</code> containing an <code>id</code>. You can then poll <code>GET /api/v1/executions/:id</code> until the status transitions to <code>COMPLETED</code>.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h4 style={{ margin: 0, color: 'white', fontSize: '0.95rem' }}>Execution Status State Machine</h4>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', background: '#090d16', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '0.85rem' }}>
            <span style={{ padding: '0.3rem 0.6rem', borderRadius: '4px', background: 'rgba(148, 163, 184, 0.2)', color: '#94a3b8', fontWeight: 700 }}>QUEUED</span>
            <ArrowRight size={14} color="#64748b" />
            <span style={{ padding: '0.3rem 0.6rem', borderRadius: '4px', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', fontWeight: 700 }}>PROCESSING</span>
            <ArrowRight size={14} color="#64748b" />
            <span style={{ padding: '0.3rem 0.6rem', borderRadius: '4px', background: 'rgba(52, 211, 153, 0.2)', color: '#34d399', fontWeight: 700 }}>COMPLETED</span>
            <span style={{ color: '#64748b', margin: '0 0.5rem' }}>or</span>
            <span style={{ padding: '0.3rem 0.6rem', borderRadius: '4px', background: 'rgba(244, 63, 94, 0.2)', color: '#f43f5e', fontWeight: 700 }}>FAILED / TIMEOUT</span>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 8: REQUESTS & LINEAGE TRACKING */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-requests" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}>
            <Activity size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>8. Request Lineage & Audit History</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Trace every execution back to the caller API key, IP address, and raw payload</p>
          </div>
        </div>

        <p style={{ fontSize: '0.95rem', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
          Every single HTTP call to Judge0 Cloud is recorded with an immutable request trace. The <strong>Requests Lineage API</strong> allows platform administrators to audit API activity, filter by status codes, and inspect execution timing breakdowns.
        </p>

        <div style={{ background: '#090d16', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: '#34d399', color: '#090d16', fontWeight: 800, fontSize: '0.75rem' }}>GET</span>
            <span style={{ fontFamily: 'monospace', fontSize: '0.95rem', color: 'white', fontWeight: 600 }}>/api/v1/requests?page=1&limit=25&status_code=201</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.825rem', color: 'var(--text-muted)' }}>
            Returns paginated list of historical API calls with request headers, duration, and associated execution IDs.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 9: WEBHOOKS & HMAC-SHA256 */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-webhooks" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(234, 179, 8, 0.15)', color: '#eab308' }}>
            <Webhook size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>9. Webhooks & HMAC-SHA256 Signatures</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Receive real-time event notifications with cryptographic payload verification</p>
          </div>
        </div>

        <p style={{ fontSize: '0.95rem', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
          Instead of continuously polling for asynchronous results, register a Webhook endpoint. When an execution, test suite, or batch completes, Judge0 Cloud dispatches an HTTP POST request to your URL signed with a <code>X-Judge0-Signature</code> header.
        </p>

        <div style={{ background: '#090d16', padding: '1.25rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
          <h4 style={{ margin: '0 0 0.5rem 0', color: 'white', fontSize: '0.95rem' }}>Verifying Webhook Signatures (Node.js)</h4>
          <pre style={{ margin: 0, padding: '1rem', fontSize: '0.825rem', color: '#f8fafc', fontFamily: 'monospace', lineHeight: 1.5, background: '#05070d', borderRadius: '6px' }}>
{`const crypto = require('crypto');

function verifyWebhook(payloadString, signatureHeader, webhookSecret) {
  const hmac = crypto.createHmac('sha256', webhookSecret);
  const digest = 'sha256=' + hmac.update(payloadString).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signatureHeader));
}`}
          </pre>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 10: SUPPORTED COMPILERS & LANGUAGES */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-languages" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(14, 165, 233, 0.15)', color: '#0ea5e9' }}>
            <FileCode size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>10. Supported Languages Catalog</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Discover available compilers, runtimes, and corresponding language IDs</p>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem' }}>Language ID</th>
                <th style={{ padding: '0.75rem' }}>Language & Version</th>
                <th style={{ padding: '0.75rem' }}>Compiler / Runtime</th>
                <th style={{ padding: '0.75rem' }}>Source File Extension</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8', fontWeight: 700 }}>71</td>
                <td style={{ padding: '0.75rem', color: 'white' }}>Python (3.10.12)</td>
                <td style={{ padding: '0.75rem', color: '#94a3b8' }}>CPython 3.10</td>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace' }}>.py</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8', fontWeight: 700 }}>54</td>
                <td style={{ padding: '0.75rem', color: 'white' }}>C++ (GCC 11.4.0)</td>
                <td style={{ padding: '0.75rem', color: '#94a3b8' }}>g++ -O2 -std=c++17</td>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace' }}>.cpp</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8', fontWeight: 700 }}>63</td>
                <td style={{ padding: '0.75rem', color: 'white' }}>JavaScript (Node.js 20.x)</td>
                <td style={{ padding: '0.75rem', color: '#94a3b8' }}>Node.js V8 Engine</td>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace' }}>.js</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8', fontWeight: 700 }}>62</td>
                <td style={{ padding: '0.75rem', color: 'white' }}>Java (OpenJDK 17)</td>
                <td style={{ padding: '0.75rem', color: '#94a3b8' }}>javac 17 & java</td>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace' }}>.java (Main.java)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 11: ANALYTICS & TELEMETRY */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-analytics" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(20, 184, 166, 0.15)', color: '#14b8a6' }}>
            <Activity size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>11. Analytics & Latency Telemetry</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Inspect P50, P95, and P99 execution latency and success rates</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#090d16', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <span style={{ color: '#34d399', fontWeight: 700, fontSize: '0.85rem' }}>GET /api/v1/analytics/overview?range=7d</span>
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Aggregate execution counts, total compute time, and error breakdowns.</p>
          </div>
          <div style={{ background: '#090d16', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <span style={{ color: '#34d399', fontWeight: 700, fontSize: '0.85rem' }}>GET /api/v1/analytics/languages</span>
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Language popularity distribution and average compile duration per runtime.</p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 12: LIMITS & QUOTAS */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-limits" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
            <Sliders size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>12. Platform Limits & Rate Quotas</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Resource bounds enforced by isolate and rate limiters</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#090d16', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Max CPU Time Limit</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8', margin: '0.25rem 0' }}>15.0 Seconds</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Default: 5.0s per process</div>
          </div>
          <div style={{ background: '#090d16', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Max Memory Allocation</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#34d399', margin: '0.25rem 0' }}>512 MB</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Default: 256 MB cgroup limit</div>
          </div>
          <div style={{ background: '#090d16', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Max Source Code Size</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#a78bfa', margin: '0.25rem 0' }}>64 KB</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Per individual submission</div>
          </div>
          <div style={{ background: '#090d16', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>API Rate Limit</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f59e0b', margin: '0.25rem 0' }}>120 Req / Min</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Returns 429 when exceeded</div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 13: COMPREHENSIVE ERROR CODES */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-errors" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(244, 63, 94, 0.15)', color: '#f43f5e' }}>
            <AlertTriangle size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>13. Errors & Troubleshooting</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Standardized error envelope format and recovery steps</p>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem' }}>HTTP Status</th>
                <th style={{ padding: '0.75rem' }}>Error Code</th>
                <th style={{ padding: '0.75rem' }}>Root Cause</th>
                <th style={{ padding: '0.75rem' }}>Resolution</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', color: '#f43f5e', fontWeight: 700 }}>400 Bad Request</td>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8' }}>INVALID_JSON / MISSING_FIELD</td>
                <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>Payload missing required fields or invalid JSON</td>
                <td style={{ padding: '0.75rem', color: '#94a3b8' }}>Check <code>language_id</code> and <code>source_code</code> fields</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', color: '#f43f5e', fontWeight: 700 }}>401 Unauthorized</td>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8' }}>INVALID_API_KEY</td>
                <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>Missing or revoked Bearer token</td>
                <td style={{ padding: '0.75rem', color: '#94a3b8' }}>Generate a new key from the API & Keys dashboard</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', color: '#f43f5e', fontWeight: 700 }}>403 Forbidden</td>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8' }}>INSUFFICIENT_SCOPE</td>
                <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>Key lacks permission for this endpoint</td>
                <td style={{ padding: '0.75rem', color: '#94a3b8' }}>Add required scope (e.g. <code>batches:create</code>) to key</td>
              </tr>
              <tr>
                <td style={{ padding: '0.75rem', color: '#f43f5e', fontWeight: 700 }}>429 Too Many Requests</td>
                <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#38bdf8' }}>RATE_LIMIT_EXCEEDED</td>
                <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>Exceeded 120 RPM rate limit</td>
                <td style={{ padding: '0.75rem', color: '#94a3b8' }}>Inspect <code>Retry-After</code> header and use batch APIs</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 14: COMPLETE 38-ENDPOINT DIRECTORY */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-all-routes" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}>
            <FileJson size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>14. Complete API Endpoint Directory (38 Routes)</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Full inventory of all production API endpoints available on this cluster</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '0.75rem' }}>
          {[
            { m: 'POST', p: '/api/v1/auth/register', d: 'Create user account' },
            { m: 'POST', p: '/api/v1/auth/login', d: 'Authenticate & issue JWT' },
            { m: 'GET', p: '/api/v1/auth/sessions', d: 'List active user sessions' },
            { m: 'DELETE', p: '/api/v1/auth/sessions', d: 'Revoke all sessions' },
            { m: 'POST', p: '/api/v1/auth/change-password', d: 'Update account password' },
            { m: 'GET', p: '/api/v1/me', d: 'Current user profile' },
            { m: 'PATCH', p: '/api/v1/me', d: 'Update user profile' },
            { m: 'GET', p: '/api/v1/me/usage', d: 'Check execution quotas' },
            { m: 'GET', p: '/api/v1/me/limits', d: 'Inspect account limits' },
            { m: 'GET', p: '/api/v1/me/activity', d: 'Recent activity events' },
            { m: 'POST', p: '/api/v1/executions', d: 'Submit single execution' },
            { m: 'GET', p: '/api/v1/executions/:id', d: 'Get execution status & output' },
            { m: 'POST', p: '/api/v1/executions/:id/retry', d: 'Re-run execution' },
            { m: 'POST', p: '/api/v1/executions/:id/cancel', d: 'Cancel running execution' },
            { m: 'POST', p: '/api/v1/test-suites', d: 'Submit multi-case test suite' },
            { m: 'GET', p: '/api/v1/test-suites/:id', d: 'Get test suite status' },
            { m: 'GET', p: '/api/v1/test-suites/:id/test-cases', d: 'Get suite test cases' },
            { m: 'POST', p: '/api/v1/batches', d: 'Submit 100+ batch cohort' },
            { m: 'GET', p: '/api/v1/batches/:id', d: 'Inspect batch metadata' },
            { m: 'GET', p: '/api/v1/batches/:id/items', d: 'Get all batch item results' },
            { m: 'GET', p: '/api/v1/batches/:id/progress', d: 'Batch real-time progress' },
            { m: 'GET', p: '/api/v1/requests', d: 'Search request audit logs' },
            { m: 'GET', p: '/api/v1/requests/:id', d: 'Inspect request lineage trace' },
            { m: 'GET', p: '/api/v1/languages', d: 'List supported compilers' },
            { m: 'GET', p: '/api/v1/languages/:id', d: 'Get compiler details' },
            { m: 'GET', p: '/api/v1/api-keys', d: 'List created API keys' },
            { m: 'POST', p: '/api/v1/api-keys', d: 'Generate new API key' },
            { m: 'GET', p: '/api/v1/api-keys/:id', d: 'Get key analytics & stats' },
            { m: 'PATCH', p: '/api/v1/api-keys/:id', d: 'Update key name & scopes' },
            { m: 'POST', p: '/api/v1/api-keys/:id/rotate', d: 'Zero-downtime key rotation' },
            { m: 'POST', p: '/api/v1/api-keys/:id/revoke', d: 'Permanently revoke key' },
            { m: 'GET', p: '/api/v1/api-keys/history', d: 'Key lifecycle audit history' },
            { m: 'GET', p: '/api/v1/webhooks', d: 'List active webhooks' },
            { m: 'POST', p: '/api/v1/webhooks', d: 'Register webhook URL' },
            { m: 'POST', p: '/api/v1/webhooks/:id/test', d: 'Dispatch test ping event' },
            { m: 'GET', p: '/api/v1/webhooks/:id/deliveries', d: 'Webhook delivery logs' },
            { m: 'DELETE', p: '/api/v1/webhooks/:id', d: 'Remove webhook registration' },
            { m: 'GET', p: '/api/v1/health', d: 'Basic cluster health probe' },
            { m: 'GET', p: '/api/v1/health/detailed', d: 'Worker & memory diagnostics' }
          ].map((route, idx) => (
            <div key={idx} style={{ background: '#090d16', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ 
                  padding: '0.15rem 0.45rem', 
                  borderRadius: '4px', 
                  fontSize: '0.7rem', 
                  fontWeight: 800,
                  background: route.m === 'POST' ? '#38bdf8' : route.m === 'GET' ? '#34d399' : route.m === 'DELETE' ? '#f43f5e' : '#f59e0b',
                  color: route.m === 'DELETE' ? 'white' : '#090d16'
                }}>
                  {route.m}
                </span>
                <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'white', fontWeight: 600 }}>{route.p}</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{route.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 15: INTERACTIVE SANDBOX TESTER */}
      {/* ------------------------------------------------------------- */}
      <section id="sec-try-it" className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1.5rem', background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.7))' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
            <Play size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', margin: 0 }}>15. Interactive Request Sandbox</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Test live execution calls directly from this page</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {/* Request Form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                Select Target Endpoint
              </label>
              <select 
                value={interactiveEndpoint} 
                onChange={(e) => setInteractiveEndpoint(e.target.value)}
                className="input"
                style={{ width: '100%', background: '#090d16', borderColor: 'var(--border)' }}
              >
                <option value="executions-create">POST /api/v1/executions (Single Snippet)</option>
                <option value="test-suites-create">POST /api/v1/test-suites (LeetCode Suite)</option>
                <option value="batches-create">POST /api/v1/batches (High-Density Cohort)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                API Key (Optional — uses logged-in session if empty)
              </label>
              <input 
                type="password"
                placeholder="jc_live_... or leave empty"
                value={interactiveApiKey}
                onChange={(e) => setInteractiveApiKey(e.target.value)}
                className="input"
                style={{ width: '100%', background: '#090d16', borderColor: 'var(--border)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                JSON Request Body
              </label>
              <textarea 
                rows={7}
                value={interactiveBody}
                onChange={(e) => setInteractiveBody(e.target.value)}
                className="input"
                style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.85rem', background: '#090d16', borderColor: 'var(--border)', resize: 'vertical' }}
              />
            </div>

            <button 
              onClick={runInteractiveTest}
              disabled={interactiveLoading}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem', fontWeight: 700 }}
            >
              {interactiveLoading ? <RefreshCw size={16} className="spin" /> : <Play size={16} />}
              {interactiveLoading ? 'Executing Sandbox Sandbox...' : 'Send Live Request'}
            </button>
          </div>

          {/* Response Inspector */}
          <div style={{ background: '#090d16', borderRadius: '10px', border: '1px solid var(--border)', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', minHeight: '300px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Live Response</span>
              {interactiveResponse && (
                <span style={{ 
                  fontSize: '0.75rem', 
                  fontWeight: 800, 
                  padding: '0.2rem 0.5rem', 
                  borderRadius: '4px',
                  background: interactiveResponse.status < 300 ? 'rgba(52, 211, 153, 0.2)' : 'rgba(244, 63, 94, 0.2)',
                  color: interactiveResponse.status < 300 ? '#34d399' : '#f43f5e'
                }}>
                  HTTP {interactiveResponse.status} {interactiveResponse.statusText}
                </span>
              )}
            </div>

            {interactiveResponse ? (
              <pre style={{ margin: 0, padding: '0.5rem', fontSize: '0.825rem', color: interactiveResponse.status < 300 ? '#34d399' : '#f43f5e', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.5, flex: 1 }}>
                {JSON.stringify(interactiveResponse.data, null, 2)}
              </pre>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Click "Send Live Request" to evaluate code in real-time.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.85rem', borderTop: '1px solid var(--border)' }}>
        Judge0 Cloud Enterprise API v1.0.0 • Production Cluster on Oracle Cloud Infrastructure • Linux cgroup v1 isolation
      </footer>
    </div>
  );
}
