const axios = require('axios');

const JUDGE0_URL = process.env.JUDGE0_URL || 'http://judge0-server:2358';

let languagesCache = null;
let languagesCacheTime = 0;

/**
 * Fetch list of supported languages from Judge0
 */
async function getLanguages() {
  const now = Date.now();
  if (languagesCache && (now - languagesCacheTime < 600000)) { // 10 min cache
    return languagesCache;
  }
  try {
    const response = await axios.get(`${JUDGE0_URL}/languages`);
    languagesCache = response.data;
    languagesCacheTime = now;
    return languagesCache;
  } catch (err) {
    console.error('[Judge0] Failed to fetch languages:', err.message);
    if (languagesCache) return languagesCache;
    // Fallback common default languages if Judge0 is starting
    return [
      { id: 71, name: "Python (3.8.1)" },
      { id: 54, name: "C++ (GCC 9.2.0)" },
      { id: 63, name: "JavaScript (Node.js 12.14.0)" },
      { id: 50, name: "C (GCC 9.2.0)" },
      { id: 62, name: "Java (OpenJDK 13.0.1)" },
      { id: 60, name: "Go (1.13.5)" },
      { id: 73, name: "Rust (1.40.0)" }
    ];
  }
}

/**
 * Helper to encode string to base64
 */
function toBase64(str) {
  if (!str) return undefined;
  return Buffer.from(str, 'utf-8').toString('base64');
}

/**
 * Helper to decode base64 string
 */
function fromBase64(b64) {
  if (!b64) return null;
  return Buffer.from(b64, 'base64').toString('utf-8');
}

/**
 * Submit code to Judge0 and wait for result
 */
async function executeSubmission({ source_code, language_id, stdin, expected_output, cpu_time_limit = 5.0, memory_limit = 256000 }) {
  try {
    const payload = {
      source_code: toBase64(source_code),
      language_id: parseInt(language_id, 10),
      stdin: toBase64(stdin),
      expected_output: toBase64(expected_output),
      cpu_time_limit: parseFloat(cpu_time_limit) || 5.0,
      memory_limit: parseInt(memory_limit, 10) || 256000
    };

    const response = await axios.post(
      `${JUDGE0_URL}/submissions?base64_encoded=true&wait=true`,
      payload,
      { timeout: 30000 }
    );

    let result = response.data;

    // If still in queue or processing, poll briefly
    if (result.status && (result.status.id === 1 || result.status.id === 2)) {
      const token = result.token;
      let attempts = 0;
      while (attempts < 15 && (result.status.id === 1 || result.status.id === 2)) {
        await new Promise(r => setTimeout(r, 1000));
        const pollRes = await axios.get(`${JUDGE0_URL}/submissions/${token}?base64_encoded=true`);
        result = pollRes.data;
        attempts++;
      }
    }

    // Decode base64 fields
    return {
      ...result,
      stdout: fromBase64(result.stdout),
      stderr: fromBase64(result.stderr),
      compile_output: fromBase64(result.compile_output),
      message: fromBase64(result.message) || result.message
    };
  } catch (err) {
    console.error('[Judge0] Error executing submission:', err.response?.data || err.message);
    throw new Error(err.response?.data?.message || err.message || 'Judge0 execution error');
  }
}

/**
 * Health check Judge0
 */
async function checkHealth() {
  try {
    const res = await axios.get(`${JUDGE0_URL}/about`, { timeout: 3000 });
    return {
      status: 'healthy',
      version: res.data?.version || 'unknown',
      details: res.data
    };
  } catch (err) {
    return {
      status: 'unhealthy',
      error: err.message
    };
  }
}

module.exports = {
  getLanguages,
  executeSubmission,
  checkHealth
};
