import React, { useState, useEffect } from 'react';
import { Play, RotateCcw, Clock, Cpu, CheckCircle2, XCircle, AlertTriangle, Copy, Check, Sliders } from 'lucide-react';
import { api } from '../api';

const BOILERPLATES = {
  71: `# Python 3
def solve():
    name = input().strip() if False else "Oracle Cloud Judge0"
    print(f"Hello, {name}!")
    print("Execution pipeline verified successfully.")

if __name__ == "__main__":
    solve()
`,
  54: `// C++ (GCC 9.2.0)
#include <iostream>
#include <vector>
#include <string>

int main() {
    std::ios_base::sync_with_stdio(false);
    std::cin.tie(NULL);
    
    std::cout << "Hello from C++ on Judge0 Cloud!" << std::endl;
    std::cout << "Vector test: ";
    std::vector<int> nums = {1, 2, 3, 4, 5};
    for (int n : nums) std::cout << n << " ";
    std::cout << std::endl;
    return 0;
}
`,
  63: `// JavaScript (Node.js)
function main() {
    const message = "Hello from JavaScript Engine!";
    console.log(message);
    const data = [10, 20, 30, 40].map(x => x * 2);
    console.log("Computed Array:", JSON.stringify(data));
}

main();
`,
  50: `// C (GCC 9.2.0)
#include <stdio.h>

int main() {
    printf("Hello from C runtime!\\n");
    return 0;
}
`,
  62: `// Java (OpenJDK 13.0.1)
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from Java runtime on Judge0!");
    }
}
`,
  60: `// Go (1.13.5)
package main

import "fmt"

func main() {
    fmt.Println("Hello from Go execution engine!")
}
`,
  73: `// Rust (1.40.0)
fn main() {
    println!("Hello from Rust runtime!");
}
`
};

export default function CodePlayground({ user, onRequireAuth }) {
  const [languages, setLanguages] = useState([]);
  const [selectedLang, setSelectedLang] = useState(71); // Python default
  const [sourceCode, setSourceCode] = useState(BOILERPLATES[71]);
  const [stdin, setStdin] = useState('');
  const [expectedOutput, setExpectedOutput] = useState('');
  const [cpuLimit, setCpuLimit] = useState(5.0);
  const [memoryLimit, setMemoryLimit] = useState(256000);
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeOutputTab, setActiveOutputTab] = useState('stdout'); // 'stdout', 'stderr', 'compile'
  const [showSettings, setShowSettings] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadLangs() {
      try {
        const res = await api.getLanguages();
        if (res.languages && res.languages.length > 0) {
          setLanguages(res.languages);
        }
      } catch (err) {
        console.error('Failed to load languages:', err);
      }
    }
    loadLangs();
  }, []);

  function handleLanguageChange(langId) {
    const id = parseInt(langId, 10);
    setSelectedLang(id);
    if (BOILERPLATES[id]) {
      setSourceCode(BOILERPLATES[id]);
    }
  }

  async function handleRunCode() {
    if (!user) {
      onRequireAuth();
      return;
    }

    if (!sourceCode.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const payload = {
        source_code: sourceCode,
        language_id: selectedLang,
        stdin: stdin || undefined,
        expected_output: expectedOutput || undefined,
        cpu_time_limit: cpuLimit,
        memory_limit: memoryLimit
      };

      const res = await api.submitCode(payload);
      setResult(res.submission || res.judge0_raw);
      
      // Auto switch to appropriate tab based on result
      if (res.submission?.compile_output) {
        setActiveOutputTab('compile');
      } else if (res.submission?.stderr) {
        setActiveOutputTab('stderr');
      } else {
        setActiveOutputTab('stdout');
      }
    } catch (err) {
      setResult({
        status_description: 'Execution Error',
        stderr: err.message,
        status_id: 13
      });
      setActiveOutputTab('stderr');
    } finally {
      setLoading(false);
    }
  }

  // Handle Ctrl+Enter / Cmd+Enter
  function handleKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRunCode();
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      setSourceCode(sourceCode.substring(0, start) + '    ' + sourceCode.substring(end));
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 4;
      }, 0);
    }
  }

  function handleCopyOutput() {
    const text = result?.stdout || result?.stderr || result?.compile_output || '';
    if (text) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const lineCount = (sourceCode.match(/\n/g) || []).length + 1;
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px', alignItems: 'start' }}>
      {/* Left Column: Code Editor & Controls */}
      <div className="glass-panel" style={{ padding: '20px' }}>
        {/* Editor Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Language:</label>
            <select
              className="select"
              style={{ width: '220px', padding: '8px 12px' }}
              value={selectedLang}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {languages.length > 0 ? (
                languages.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))
              ) : (
                <>
                  <option value={71}>Python (3.8.1)</option>
                  <option value={54}>C++ (GCC 9.2.0)</option>
                  <option value={63}>JavaScript (Node.js)</option>
                  <option value={50}>C (GCC 9.2.0)</option>
                  <option value={62}>Java (OpenJDK 13)</option>
                  <option value={60}>Go (1.13.5)</option>
                  <option value={73}>Rust (1.40.0)</option>
                </>
              )}
            </select>

            <button
              className="btn btn-secondary"
              style={{ padding: '8px 12px', fontSize: '13px' }}
              onClick={() => BOILERPLATES[selectedLang] && setSourceCode(BOILERPLATES[selectedLang])}
              title="Reset boilerplate"
            >
              <RotateCcw size={14} />
              Reset
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              className={`btn ${showSettings ? 'btn-secondary' : 'btn-secondary'}`}
              style={{ padding: '8px 12px', fontSize: '13px' }}
              onClick={() => setShowSettings(!showSettings)}
              title="Execution Limits"
            >
              <Sliders size={14} />
              Limits
            </button>

            <button
              className="btn btn-primary"
              style={{ padding: '8px 20px', fontSize: '14px' }}
              onClick={handleRunCode}
              disabled={loading}
            >
              <Play size={15} fill={loading ? 'none' : 'currentColor'} />
              {loading ? 'Executing...' : 'Run Code (⌘+Enter)'}
            </button>
          </div>
        </div>

        {/* Execution Limits Bar (Collapsible) */}
        {showSettings && (
          <div className="glass-panel-subtle" style={{ padding: '12px 16px', marginBottom: '16px', display: 'flex', gap: '20px', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
              <Clock size={15} color="var(--accent)" />
              <label>CPU Time Limit (s):</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="15"
                value={cpuLimit}
                onChange={(e) => setCpuLimit(parseFloat(e.target.value))}
                className="input"
                style={{ width: '80px', padding: '4px 8px' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
              <Cpu size={15} color="var(--accent)" />
              <label>Memory Limit (KB):</label>
              <input
                type="number"
                step="10000"
                min="10000"
                max="512000"
                value={memoryLimit}
                onChange={(e) => setMemoryLimit(parseInt(e.target.value, 10))}
                className="input"
                style={{ width: '110px', padding: '4px 8px' }}
              />
            </div>
          </div>
        )}

        {/* Code Editor Container */}
        <div className="code-editor-wrapper">
          <pre className="line-numbers">{lineNumbers}</pre>
          <textarea
            className="code-textarea"
            value={sourceCode}
            onChange={(e) => setSourceCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck="false"
            placeholder="// Enter your source code here..."
          />
        </div>

        {/* Custom Stdin & Expected Output */}
        <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
              Standard Input (stdin):
            </label>
            <textarea
              className="textarea"
              rows={3}
              style={{ fontFamily: 'var(--code-font)', fontSize: '13px' }}
              placeholder="Input parameters passed to program..."
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
              Expected Output (Optional verification):
            </label>
            <textarea
              className="textarea"
              rows={3}
              style={{ fontFamily: 'var(--code-font)', fontSize: '13px' }}
              placeholder="Expected string to verify correctness..."
              value={expectedOutput}
              onChange={(e) => setExpectedOutput(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Right Column: Execution Output Pane */}
      <div className="glass-panel" style={{ padding: '20px', minHeight: '520px', display: 'flex', flexDirection: 'column' }}>
        {/* Output Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '14px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Execution Console</h3>
            {result?.status_description && (
              <span className={`badge ${
                result.status_id === 3 ? 'badge-success' :
                result.status_id === 6 ? 'badge-danger' :
                result.status_id === 5 ? 'badge-warning' : 'badge-danger'
              }`}>
                {result.status_id === 3 && <CheckCircle2 size={13} />}
                {result.status_id === 6 && <XCircle size={13} />}
                {result.status_id === 5 && <AlertTriangle size={13} />}
                {result.status_description}
              </span>
            )}
          </div>

          {result && (
            <button
              className="btn btn-secondary"
              style={{ padding: '4px 10px', fontSize: '12px' }}
              onClick={handleCopyOutput}
            >
              {copied ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>

        {/* Metrics Row */}
        {result && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '14px' }}>
            <div className="glass-panel-subtle" style={{ padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Execution Time</div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--accent)', marginTop: '2px' }}>
                {result.execution_time ? `${result.execution_time}s` : '0.00s'}
              </div>
            </div>

            <div className="glass-panel-subtle" style={{ padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Memory Used</div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--accent)', marginTop: '2px' }}>
                {result.memory_used ? `${Math.round(result.memory_used)} KB` : '0 KB'}
              </div>
            </div>

            <div className="glass-panel-subtle" style={{ padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Exit Code</div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: result.exit_code === 0 ? '#34d399' : '#f87171', marginTop: '2px' }}>
                {result.exit_code !== undefined && result.exit_code !== null ? result.exit_code : 0}
              </div>
            </div>
          </div>
        )}

        {/* Tab Buttons for stdout, stderr, compile */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
          <button
            className={`nav-btn ${activeOutputTab === 'stdout' ? 'active' : ''}`}
            style={{ padding: '6px 12px', fontSize: '13px' }}
            onClick={() => setActiveOutputTab('stdout')}
          >
            stdout {result?.stdout ? '●' : ''}
          </button>
          <button
            className={`nav-btn ${activeOutputTab === 'stderr' ? 'active' : ''}`}
            style={{ padding: '6px 12px', fontSize: '13px' }}
            onClick={() => setActiveOutputTab('stderr')}
          >
            stderr {result?.stderr ? '●' : ''}
          </button>
          <button
            className={`nav-btn ${activeOutputTab === 'compile' ? 'active' : ''}`}
            style={{ padding: '6px 12px', fontSize: '13px' }}
            onClick={() => setActiveOutputTab('compile')}
          >
            Compiler Output {result?.compile_output ? '●' : ''}
          </button>
        </div>

        {/* Output Content Area */}
        <div style={{
          flex: 1,
          background: '#070a12',
          borderRadius: '8px',
          border: '1px solid var(--border-color)',
          padding: '14px',
          fontFamily: 'var(--code-font)',
          fontSize: '13px',
          overflow: 'auto',
          minHeight: '260px'
        }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', gap: '10px' }}>
              <div style={{
                width: '18px',
                height: '18px',
                border: '2px solid rgba(56, 189, 248, 0.3)',
                borderTopColor: '#38bdf8',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
              Sandboxing & executing on Oracle Cloud...
            </div>
          ) : result ? (
            activeOutputTab === 'stdout' ? (
              result.stdout ? (
                <pre style={{ color: '#38bdf8', whiteSpace: 'pre-wrap' }}>{result.stdout}</pre>
              ) : (
                <span style={{ color: '#475569' }}>[No output was printed to stdout]</span>
              )
            ) : activeOutputTab === 'stderr' ? (
              result.stderr ? (
                <pre style={{ color: '#f87171', whiteSpace: 'pre-wrap' }}>{result.stderr}</pre>
              ) : (
                <span style={{ color: '#475569' }}>[No errors printed to stderr]</span>
              )
            ) : (
              result.compile_output ? (
                <pre style={{ color: '#fbbf24', whiteSpace: 'pre-wrap' }}>{result.compile_output}</pre>
              ) : (
                <span style={{ color: '#475569' }}>[No compilation messages]</span>
              )
            )
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#475569' }}>
              Click "Run Code" to execute program
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
