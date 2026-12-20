import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { 
  Play, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Terminal, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Cpu, 
  Layers, 
  Boxes, 
  Zap,
  Activity,
  AlertCircle,
  FileCode
} from 'lucide-react';

const DEFAULT_CODES = {
  71: `# Python 3.8.1
def solve():
    name = input().strip() if False else "Oracle Cloud Judge0"
    print(f"Hello, {name}!")
    print("Execution pipeline verified successfully.")

if __name__ == "__main__":
    solve()`,
  54: `// C++ (GCC 9.2.0)
#include <iostream>
#include <vector>
#include <string>

int main() {
    std::ios_base::sync_with_stdio(false);
    std::cin.tie(NULL);
    std::cout << "Hello from C++ sandbox on Judge0!" << std::endl;
    return 0;
}`,
  63: `// JavaScript (Node.js 12.14.0)
const fs = require('fs');

function main() {
    console.log("Hello from Node.js runtime!");
    console.log("Processed in sandbox.");
}

main();`,
  62: `// Java (OpenJDK 13.0.1)
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from Java runtime!");
    }
}`
};

export default function Playground({ user, onRequireAuth }) {
  const [mode, setMode] = useState('single'); // 'single' | 'test_suite' | 'batch'
  const [languages, setLanguages] = useState([]);
  const [selectedLang, setSelectedLang] = useState(71); // Python default
  const [sourceCode, setSourceCode] = useState(DEFAULT_CODES[71]);
  const [stdin, setStdin] = useState('');
  const [expectedOutput, setExpectedOutput] = useState('');
  const [cpuLimit, setCpuLimit] = useState(5.0);
  const [memoryLimit, setMemoryLimit] = useState(256000);

  // Test Suite mode state
  const [testCases, setTestCases] = useState([
    { id: 1, stdin: '1 2', expected_output: '3' },
    { id: 2, stdin: '5 5', expected_output: '10' },
    { id: 3, stdin: '-1 1', expected_output: '0' }
  ]);

  // Batch Mode state
  const [batchItems, setBatchItems] = useState([
    { id: 1, language_id: 71, source_code: 'print("Problem 1 Solved")' },
    { id: 2, language_id: 54, source_code: '#include <iostream>\nint main(){ std::cout << "Problem 2 Solved"; return 0; }' }
  ]);

  // Execution result state
  const [isRunning, setIsRunning] = useState(false);
  const [singleResult, setSingleResult] = useState(null);
  const [suiteResult, setSuiteResult] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [activeConsoleTab, setActiveConsoleTab] = useState('stdout');
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    api.getLanguages()
      .then(res => {
        if (res.data && res.data.length > 0) {
          setLanguages(res.data);
        }
      })
      .catch(console.error);
  }, []);

  const handleLanguageChange = (id) => {
    const langId = parseInt(id, 10);
    setSelectedLang(langId);
    if (DEFAULT_CODES[langId]) {
      setSourceCode(DEFAULT_CODES[langId]);
    }
  };

  const handleRun = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }

    setIsRunning(true);
    setErrorMsg(null);

    try {
      if (mode === 'single') {
        const res = await api.runSingle({
          language_id: selectedLang,
          source_code: sourceCode,
          stdin: stdin || undefined,
          expected_output: expectedOutput || undefined,
          cpu_time_limit: cpuLimit,
          memory_limit: memoryLimit
        });
        setSingleResult(res.data);
        setActiveConsoleTab(res.data.stderr ? 'stderr' : (res.data.compile_output ? 'compiler' : 'stdout'));
      } else if (mode === 'test_suite') {
        const res = await api.runTestSuite({
          language_id: selectedLang,
          source_code: sourceCode,
          test_cases: testCases.map(tc => ({ stdin: tc.stdin, expected_output: tc.expected_output })),
          cpu_time_limit: cpuLimit,
          memory_limit: memoryLimit
        });
        setSuiteResult(res.data);
      } else if (mode === 'batch') {
        const res = await api.runBatch({
          items: batchItems.map(b => ({ language_id: b.language_id, source_code: b.source_code })),
          is_async: false
        });
        setBatchResult(res.data);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsRunning(false);
    }
  };

  const addTestCase = () => {
    setTestCases([...testCases, { id: Date.now(), stdin: '', expected_output: '' }]);
  };

  const removeTestCase = (id) => {
    if (testCases.length > 1) {
      setTestCases(testCases.filter(tc => tc.id !== id));
    }
  };

  const updateTestCase = (id, field, val) => {
    setTestCases(testCases.map(tc => tc.id === id ? { ...tc, [field]: val } : tc));
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Mode Selector & Toolbar */}
      <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Execution Model:</span>
          
          <button
            onClick={() => setMode('single')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.35rem 0.85rem',
              fontSize: '0.825rem',
              fontWeight: 600,
              borderRadius: 'var(--radius-sm)',
              background: mode === 'single' ? '#2563eb' : '#1e293b',
              color: mode === 'single' ? 'white' : 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
              cursor: 'pointer'
            }}
          >
            <Zap size={14} />
            Single Run
          </button>

          <button
            onClick={() => setMode('test_suite')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.35rem 0.85rem',
              fontSize: '0.825rem',
              fontWeight: 600,
              borderRadius: 'var(--radius-sm)',
              background: mode === 'test_suite' ? '#2563eb' : '#1e293b',
              color: mode === 'test_suite' ? 'white' : 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
              cursor: 'pointer'
            }}
          >
            <Layers size={14} />
            Test Cases Suite
          </button>

          <button
            onClick={() => setMode('batch')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.35rem 0.85rem',
              fontSize: '0.825rem',
              fontWeight: 600,
              borderRadius: 'var(--radius-sm)',
              background: mode === 'batch' ? '#2563eb' : '#1e293b',
              color: mode === 'batch' ? 'white' : 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
              cursor: 'pointer'
            }}
          >
            <Boxes size={14} />
            Multi-Problem Batch
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {mode !== 'batch' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Language:</span>
              <select
                value={selectedLang}
                onChange={(e) => handleLanguageChange(e.target.value)}
                style={{ minWidth: '180px', fontWeight: 500 }}
              >
                {languages.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={() => setSourceCode(DEFAULT_CODES[selectedLang] || '')}
            className="btn btn-secondary"
            style={{ padding: '0.45rem 0.8rem', fontSize: '0.8rem', gap: '0.35rem' }}
          >
            <RotateCcw size={13} />
            Reset
          </button>

          <button
            onClick={handleRun}
            disabled={isRunning}
            className="btn btn-primary"
            style={{ minWidth: '140px', gap: '0.4rem' }}
          >
            <Play size={14} />
            {isRunning ? 'Running...' : 'Run Code'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div style={{ padding: '0.75rem 1rem', background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)', borderRadius: 'var(--radius-sm)', color: '#fb7185', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} />
          <span><strong>Error:</strong> {errorMsg}</span>
        </div>
      )}

      {/* Main Work Area */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: '1.25rem' }}>
        {/* Left Side: Code Editor & Inputs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '0.65rem 1rem', borderBottom: '1px solid var(--border)', background: '#0b1120', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                <FileCode size={14} />
                Source Code Editor
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>Ctrl + Enter to run</span>
            </div>
            <textarea
              value={sourceCode}
              onChange={(e) => setSourceCode(e.target.value)}
              spellCheck="false"
              style={{
                width: '100%',
                height: '380px',
                background: '#090d16',
                border: 'none',
                borderRadius: 0,
                padding: '1rem',
                fontFamily: 'Fira Code, monospace',
                fontSize: '0.875rem',
                lineHeight: 1.6,
                color: '#e2e8f0',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Mode-Specific Input Modules */}
          {mode === 'single' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="glass-panel" style={{ padding: '0.85rem' }}>
                <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Standard Input (stdin):</div>
                <textarea
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  placeholder="Optional input parameters..."
                  rows={4}
                  style={{ width: '100%', fontFamily: 'Fira Code, monospace', fontSize: '0.8rem' }}
                />
              </div>
              <div className="glass-panel" style={{ padding: '0.85rem' }}>
                <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Expected Output (Verification):</div>
                <textarea
                  value={expectedOutput}
                  onChange={(e) => setExpectedOutput(e.target.value)}
                  placeholder="Optional expected stdout..."
                  rows={4}
                  style={{ width: '100%', fontFamily: 'Fira Code, monospace', fontSize: '0.8rem' }}
                />
              </div>
            </div>
          )}

          {mode === 'test_suite' && (
            <div className="glass-panel" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Test Cases Suite ({testCases.length} Cases)</span>
                <button onClick={addTestCase} className="btn btn-secondary" style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem', gap: '0.35rem' }}>
                  <Plus size={12} />
                  Add Test Case
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '240px', overflowY: 'auto' }}>
                {testCases.map((tc, idx) => (
                  <div key={tc.id} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: '#0b1120', padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-subtle)', width: '20px' }}>#{idx + 1}</span>
                    <input
                      placeholder="stdin"
                      value={tc.stdin}
                      onChange={(e) => updateTestCase(tc.id, 'stdin', e.target.value)}
                      style={{ flex: 1, fontSize: '0.8rem', fontFamily: 'monospace' }}
                    />
                    <input
                      placeholder="expected output"
                      value={tc.expected_output}
                      onChange={(e) => updateTestCase(tc.id, 'expected_output', e.target.value)}
                      style={{ flex: 1, fontSize: '0.8rem', fontFamily: 'monospace' }}
                    />
                    <button onClick={() => removeTestCase(tc.id)} className="btn btn-danger" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Output Console & Diagnostics */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '0.65rem 1rem', borderBottom: '1px solid var(--border)', background: '#0b1120', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              <Terminal size={14} />
              Execution Console
            </div>
            {singleResult && (
              <span className={`badge ${singleResult.status_id === 3 ? 'badge-success' : 'badge-danger'}`}>
                {singleResult.status}
              </span>
            )}
          </div>

          {/* Telemetry Header */}
          {singleResult && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', padding: '0.75rem 1rem', background: 'rgba(30, 41, 59, 0.4)', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', color: 'var(--text-subtle)' }}>
                  <Clock size={11} />
                  Time
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#38bdf8' }}>{singleResult.execution_time ? `${singleResult.execution_time}s` : '0.00s'}</div>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', color: 'var(--text-subtle)' }}>
                  <Cpu size={11} />
                  Memory
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#38bdf8' }}>{singleResult.memory_used_kb ? `${singleResult.memory_used_kb} KB` : '0 KB'}</div>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', color: 'var(--text-subtle)' }}>
                  <Activity size={11} />
                  Exit Code
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: singleResult.exit_code === 0 ? '#34d399' : '#fb7185' }}>{singleResult.exit_code !== null ? singleResult.exit_code : 0}</div>
              </div>
            </div>
          )}

          {/* Console Tab Selector */}
          {mode === 'single' && (
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: '#090d16' }}>
              {['stdout', 'stderr', 'compiler'].map(tab => {
                const isActive = activeConsoleTab === tab;
                const hasDot = (tab === 'stdout' && singleResult?.stdout) || (tab === 'stderr' && singleResult?.stderr) || (tab === 'compiler' && singleResult?.compile_output);
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveConsoleTab(tab)}
                    style={{
                      padding: '0.5rem 1rem',
                      fontSize: '0.775rem',
                      fontWeight: 600,
                      color: isActive ? 'white' : 'var(--text-muted)',
                      background: isActive ? '#0f172a' : 'transparent',
                      border: 'none',
                      borderBottom: isActive ? '2px solid var(--accent-blue)' : 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    {tab.toUpperCase()}
                    {hasDot && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: tab === 'stderr' ? '#f43f5e' : '#38bdf8' }} />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Console Output Viewer */}
          <div style={{ flex: 1, padding: '1rem', background: '#070a12', overflowY: 'auto', minHeight: '320px', fontFamily: 'Fira Code, monospace', fontSize: '0.825rem', lineHeight: 1.5 }}>
            {mode === 'single' && (
              <div>
                {activeConsoleTab === 'stdout' && (
                  <pre style={{ color: '#38bdf8', whiteSpace: 'pre-wrap' }}>{singleResult?.stdout || '// No standard output generated.'}</pre>
                )}
                {activeConsoleTab === 'stderr' && (
                  <pre style={{ color: '#fb7185', whiteSpace: 'pre-wrap' }}>{singleResult?.stderr || '// No standard error messages.'}</pre>
                )}
                {activeConsoleTab === 'compiler' && (
                  <pre style={{ color: '#fbbf24', whiteSpace: 'pre-wrap' }}>{singleResult?.compile_output || '// No compiler messages.'}</pre>
                )}
              </div>
            )}

            {mode === 'test_suite' && suiteResult && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', background: '#0f172a', borderRadius: 'var(--radius-sm)' }}>
                  <span style={{ fontWeight: 600 }}>Suite Evaluation:</span>
                  <span className={`badge ${suiteResult.status === 'passed' ? 'badge-success' : 'badge-danger'}`}>
                    {suiteResult.passed_test_cases} / {suiteResult.total_test_cases} Passed
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {suiteResult.test_cases?.map((tc, idx) => (
                    <div key={tc.id || idx} style={{ padding: '0.65rem', background: '#0b1120', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Test Case #{idx + 1}</span>
                        <span className={`badge ${tc.status === 'passed' ? 'badge-success' : 'badge-danger'}`}>{tc.status}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Output: <code style={{ color: '#38bdf8' }}>{tc.actual_output || '(none)'}</code></div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>Time: {tc.execution_time}s | Memory: {tc.memory_used}KB</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mode === 'batch' && batchResult && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', background: '#0f172a', borderRadius: 'var(--radius-sm)' }}>
                  <span style={{ fontWeight: 600 }}>Batch Progress:</span>
                  <span className="badge badge-info">{batchResult.completed_items} / {batchResult.total_items} Completed</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#1e293b', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${batchResult.progress || 100}%`, height: '100%', background: '#3b82f6', transition: 'width 0.3s ease' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {batchResult.items?.map((item, idx) => (
                    <div key={item.id || idx} style={{ padding: '0.5rem 0.75rem', background: '#0b1120', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Problem #{idx + 1}</span>
                      <span className={`badge ${item.status === 'passed' ? 'badge-success' : 'badge-warning'}`}>{item.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
