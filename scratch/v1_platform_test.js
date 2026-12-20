const { performance } = require('perf_hooks');

const BASE_URL = 'http://129.225.66.130';
const API_URL = `${BASE_URL}/api/v1`;

let userToken = null;
let apiKeyToken = null;
let apiKeyId = null;
let userId = null;

async function runTests() {
  console.log('========================================================================');
  console.log('         JUDGE0 CLOUD PLATFORM v1.0.0 END-TO-END VERIFICATION           ');
  console.log('========================================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    process.stdout.write(`• ${name.padEnd(55, '.')} `);
    try {
      await fn();
      console.log('✅ PASS');
      passed++;
    } catch (err) {
      console.log('❌ FAIL');
      console.error(`  Error: ${err.message}`);
      failed++;
    }
  }

  // 1. Health & Cluster Status
  await test('GET /api/v1/health & /health/detailed', async () => {
    const res = await fetch(`${API_URL}/health/detailed`).then(r => r.json());
    if (!res.success || res.data?.cluster_status !== 'healthy') {
      throw new Error(`Cluster unhealthy: ${JSON.stringify(res)}`);
    }
  });

  // 2. OpenAPI Spec & Interactive Docs
  await test('GET /openapi.json & /docs', async () => {
    const spec = await fetch(`${BASE_URL}/openapi.json`).then(r => r.json());
    if (!spec.openapi || !spec.paths['/executions']) {
      throw new Error('Invalid OpenAPI JSON schema');
    }
    const docs = await fetch(`${BASE_URL}/docs`).then(r => r.text());
    if (!docs.includes('SwaggerUIBundle')) {
      throw new Error('Swagger UI docs not rendered');
    }
  });

  // 3. Register & Login
  await test('POST /api/v1/auth/register & /auth/login', async () => {
    const email = `test_${Date.now()}@example.com`;
    const regRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Saketh Reddy', email, password: 'SecurePassword123!', company: 'Judge0 Cloud' })
    }).then(r => r.json());

    if (!regRes.success || !regRes.data?.token) {
      throw new Error(`Registration failed: ${JSON.stringify(regRes)}`);
    }

    userToken = regRes.data.token;
    userId = regRes.data.user.id;

    // Test Login
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'SecurePassword123!' })
    }).then(r => r.json());

    if (!loginRes.success || !loginRes.data?.token) {
      throw new Error('Login failed');
    }
  });

  // 4. Session Listing & Profile
  await test('GET /api/v1/auth/me & /auth/sessions', async () => {
    const meRes = await fetch(`${API_URL}/auth/me`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    }).then(r => r.json());
    if (!meRes.success || meRes.data?.user?.email === undefined) throw new Error('Me profile failed');

    const sessRes = await fetch(`${API_URL}/auth/sessions`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    }).then(r => r.json());
    if (!sessRes.success || !Array.isArray(sessRes.data) || sessRes.data.length === 0) throw new Error('Sessions listing failed');
  });

  // 5. Create API Key with Scopes
  await test('POST /api/v1/api-keys (jc_live_ key generation)', async () => {
    const keyRes = await fetch(`${API_URL}/api-keys`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'Backend Production Key',
        environment: 'live',
        scopes: ['executions:create', 'executions:read', 'test_suites:create', 'test_suites:read', 'batches:create', 'batches:read', 'requests:read', 'usage:read']
      })
    }).then(r => r.json());

    if (!keyRes.success || !keyRes.data?.secret_key?.startsWith('jc_live_')) {
      throw new Error(`API key generation failed: ${JSON.stringify(keyRes)}`);
    }

    apiKeyToken = keyRes.data.secret_key;
    apiKeyId = keyRes.data.id;
  });

  // 6. SINGLE Execution via API Key
  await test('POST /api/v1/executions (SINGLE mode via API Key)', async () => {
    const execRes = await fetch(`${API_URL}/executions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKeyToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        language_id: 71,
        source_code: 'print(f"Computed Result: {2 ** 10}")',
        expected_output: 'Computed Result: 1024\n'
      })
    }).then(r => r.json());

    if (!execRes.success || execRes.data?.status_id !== 3 || !execRes.data?.stdout?.includes('1024')) {
      throw new Error(`Single execution failed: ${JSON.stringify(execRes)}`);
    }
  });

  // 7. TEST_SUITE Execution (Multi-Test Cases)
  await test('POST /api/v1/test-suites (TEST_SUITE mode)', async () => {
    const tsRes = await fetch(`${API_URL}/test-suites`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        language_id: 54, // C++
        source_code: `
          #include <iostream>
          int main() {
              int a, b;
              if (std::cin >> a >> b) {
                  std::cout << (a + b) << std::endl;
              }
              return 0;
          }
        `,
        test_cases: [
          { stdin: '2 3', expected_output: '5\n' },
          { stdin: '10 20', expected_output: '30\n' },
          { stdin: '-5 5', expected_output: '0\n' }
        ]
      })
    }).then(r => r.json());

    if (!tsRes.success || tsRes.data?.passed_test_cases !== 3) {
      throw new Error(`Test suite failed: ${JSON.stringify(tsRes)}`);
    }
  });

  // 8. BATCH Execution (Multi-Problem Runner)
  await test('POST /api/v1/batches (BATCH mode)', async () => {
    const batchRes = await fetch(`${API_URL}/batches`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKeyToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        items: [
          { language_id: 71, source_code: 'print("Problem A Passed")' },
          { language_id: 71, source_code: 'print("Problem B Passed")' }
        ],
        is_async: false
      })
    }).then(r => r.json());

    if (!batchRes.success || batchRes.data?.passed_items !== 2) {
      throw new Error(`Batch execution failed: ${JSON.stringify(batchRes)}`);
    }
  });

  // 9. Idempotency Protection Test
  await test('Idempotency-Key Header (Duplicate Replay Check)', async () => {
    const idemKey = `idem_${Date.now()}`;
    const payload = {
      language_id: 71,
      source_code: 'print("Idempotency Verification")'
    };

    // First call
    const res1 = await fetch(`${API_URL}/executions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idemKey
      },
      body: JSON.stringify(payload)
    }).then(r => r.json());

    // Duplicate call with same Idempotency-Key
    const res2 = await fetch(`${API_URL}/executions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idemKey
      },
      body: JSON.stringify(payload)
    }).then(r => r.json());

    if (!res2.data?.idempotent_replay) {
      throw new Error('Idempotency protection failed to intercept duplicate call');
    }
  });

  // 10. Webhook Registration & Dispatch Ping
  await test('POST /api/v1/webhooks & /webhooks/:id/test', async () => {
    const whRes = await fetch(`${API_URL}/webhooks`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        url: 'https://httpbin.org/post',
        description: 'Test Webhook Receiver',
        events: ['execution.completed', 'execution.failed']
      })
    }).then(r => r.json());

    if (!whRes.success || !whRes.data?.webhook?.id) throw new Error('Webhook registration failed');

    const testPing = await fetch(`${API_URL}/webhooks/${whRes.data.webhook.id}/test`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${userToken}` }
    }).then(r => r.json());

    if (!testPing.success) throw new Error('Webhook test ping failed');
  });

  // 11. Real Database Analytics & Latency Percentiles
  await test('GET /api/v1/analytics/overview (P50/P95 latency)', async () => {
    const aRes = await fetch(`${API_URL}/analytics/overview?range=24h`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    }).then(r => r.json());

    if (!aRes.success || aRes.data?.requests?.total === undefined || aRes.data?.performance?.p50_latency_sec === undefined) {
      throw new Error(`Analytics query failed: ${JSON.stringify(aRes)}`);
    }
  });

  // 12. Request Lineage & Audit
  await test('GET /api/v1/requests (Audit Lineage & Pagination)', async () => {
    const rRes = await fetch(`${API_URL}/requests?limit=10`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    }).then(r => r.json());

    if (!rRes.success || !Array.isArray(rRes.data) || rRes.data.length === 0) {
      throw new Error('Request history query failed');
    }
  });

  console.log('\n========================================================================');
  console.log(` VERIFICATION SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('========================================================================\n');
}

runTests().catch(console.error);
