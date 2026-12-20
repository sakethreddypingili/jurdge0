const db = require('../db');
const judge0 = require('./judge0');
const webhookService = require('./webhookService');
const idGen = require('../utils/id');

/**
 * Common Execution Engine Abstraction
 */

// 1. Execute SINGLE
async function runSingle({ requestId, userId, apiKeyId, languageId, sourceCode, stdin, expectedOutput, cpuLimit, memoryLimit }) {
  const execId = idGen.execution();
  const languages = await judge0.getLanguages();
  const langObj = languages.find(l => l.id === parseInt(languageId, 10));
  const languageName = langObj ? langObj.name : `Language #${languageId}`;

  // Insert initial execution row
  await db.query(
    `INSERT INTO executions (
      id, request_id, user_id, api_key_id, language_id, language_name,
      source_code, stdin, expected_output, status_id, status_description
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [execId, requestId, userId, apiKeyId || null, parseInt(languageId, 10), languageName, sourceCode, stdin || null, expectedOutput || null, 1, 'In Queue']
  );

  // Notify queued webhook
  webhookService.dispatchWebhook(userId, 'execution.queued', { request_id: requestId, execution_id: execId, language: languageName }).catch(console.error);

  try {
    const judgeResult = await judge0.executeSubmission({
      source_code: sourceCode,
      language_id: languageId,
      stdin,
      expected_output: expectedOutput,
      cpu_time_limit: cpuLimit,
      memory_limit: memoryLimit
    });

    const token = judgeResult.token || null;
    const statusId = judgeResult.status?.id || 3;
    const statusDesc = judgeResult.status?.description || 'Completed';
    const stdout = judgeResult.stdout || null;
    const stderr = judgeResult.stderr || null;
    const compileOutput = judgeResult.compile_output || null;
    const message = judgeResult.message || null;
    const executionTime = judgeResult.time ? parseFloat(judgeResult.time) : null;
    const memoryUsed = judgeResult.memory ? parseFloat(judgeResult.memory) : null;
    const exitCode = judgeResult.exit_code !== undefined ? judgeResult.exit_code : null;

    // Update execution & request row
    const updateRes = await db.query(
      `UPDATE executions SET
        judge0_token = $1,
        status_id = $2,
        status_description = $3,
        stdout = $4,
        stderr = $5,
        compile_output = $6,
        message = $7,
        execution_time = $8,
        memory_used = $9,
        exit_code = $10,
        completed_at = NOW()
      WHERE id = $11
      RETURNING *`,
      [token, statusId, statusDesc, stdout, stderr, compileOutput, message, executionTime, memoryUsed, exitCode, execId]
    );

    await db.query(`UPDATE requests SET status = 'completed', completed_at = NOW() WHERE id = $1`, [requestId]);

    // Aggregate to usage table
    recordAggregateUsage(userId, apiKeyId, statusId === 3, executionTime, memoryUsed, languageName, statusDesc).catch(console.error);

    const finishedExec = updateRes.rows[0];

    // Notify completed webhook
    const eventType = statusId === 3 ? 'execution.completed' : 'execution.failed';
    webhookService.dispatchWebhook(userId, eventType, {
      request_id: requestId,
      execution_id: execId,
      status: statusDesc,
      execution_time: executionTime,
      memory_used: memoryUsed
    }).catch(console.error);

    return finishedExec;
  } catch (err) {
    await db.query(
      `UPDATE executions SET status_id = 13, status_description = 'Internal Error', stderr = $1, completed_at = NOW() WHERE id = $2`,
      [err.message, execId]
    );
    await db.query(`UPDATE requests SET status = 'failed', completed_at = NOW() WHERE id = $1`, [requestId]);

    webhookService.dispatchWebhook(userId, 'execution.failed', { request_id: requestId, execution_id: execId, error: err.message }).catch(console.error);
    throw err;
  }
}

// 2. Execute TEST_SUITE
async function runTestSuite({ requestId, userId, apiKeyId, languageId, sourceCode, testCases = [], cpuLimit, memoryLimit, isAsync = false }) {
  const suiteId = idGen.testSuite();
  const languages = await judge0.getLanguages();
  const langObj = languages.find(l => l.id === parseInt(languageId, 10));
  const languageName = langObj ? langObj.name : `Language #${languageId}`;

  const totalCases = testCases.length;

  await db.query(
    `INSERT INTO test_suites (
      id, request_id, user_id, api_key_id, language_id, language_name,
      source_code, total_test_cases, passed_test_cases, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [suiteId, requestId, userId, apiKeyId || null, parseInt(languageId, 10), languageName, sourceCode, totalCases, 0, 'queued']
  );

  // Insert individual test cases
  const tcRecords = [];
  for (const tc of testCases) {
    const tcId = idGen.testCase();
    await db.query(
      `INSERT INTO test_cases (id, test_suite_id, stdin, expected_output, status)
       VALUES ($1, $2, $3, $4, 'queued')`,
      [tcId, suiteId, tc.stdin || null, tc.expected_output || null]
    );
    tcRecords.push({ id: tcId, stdin: tc.stdin, expected_output: tc.expected_output });
  }

  // Worker loop to execute all test cases
  const executeWork = async () => {
    await db.query(`UPDATE requests SET status = 'processing' WHERE id = $1`, [requestId]);
    await db.query(`UPDATE test_suites SET status = 'processing' WHERE id = $1`, [suiteId]);

    let passedCount = 0;
    let totalTime = 0;
    let peakMem = 0;

    for (const tc of tcRecords) {
      try {
        const res = await judge0.executeSubmission({
          source_code: sourceCode,
          language_id: languageId,
          stdin: tc.stdin,
          expected_output: tc.expected_output,
          cpu_time_limit: cpuLimit,
          memory_limit: memoryLimit
        });

        const isPassed = res.status?.id === 3;
        if (isPassed) passedCount++;
        const execTime = res.time ? parseFloat(res.time) : 0;
        const execMem = res.memory ? parseFloat(res.memory) : 0;

        totalTime += execTime;
        if (execMem > peakMem) peakMem = execMem;

        await db.query(
          `UPDATE test_cases SET
            status = $1,
            actual_output = $2,
            stderr = $3,
            compile_output = $4,
            execution_time = $5,
            memory_used = $6
          WHERE id = $7`,
          [
            isPassed ? 'passed' : res.status?.description || 'failed',
            res.stdout || null,
            res.stderr || null,
            res.compile_output || null,
            execTime,
            execMem,
            tc.id
          ]
        );
      } catch (err) {
        await db.query(
          `UPDATE test_cases SET status = 'error', stderr = $1 WHERE id = $2`,
          [err.message, tc.id]
        );
      }
    }

    const finalStatus = passedCount === totalCases ? 'passed' : 'failed';
    const suiteRes = await db.query(
      `UPDATE test_suites SET
        passed_test_cases = $1,
        status = $2,
        aggregate_time = $3,
        peak_memory = $4,
        completed_at = NOW()
      WHERE id = $5
      RETURNING *`,
      [passedCount, finalStatus, totalTime, peakMem, suiteId]
    );

    await db.query(`UPDATE requests SET status = 'completed', completed_at = NOW() WHERE id = $1`, [requestId]);

    recordAggregateUsage(userId, apiKeyId, finalStatus === 'passed', totalTime, peakMem, languageName, finalStatus).catch(console.error);

    webhookService.dispatchWebhook(userId, 'test_suite.completed', {
      request_id: requestId,
      test_suite_id: suiteId,
      total_test_cases: totalCases,
      passed_test_cases: passedCount,
      status: finalStatus
    }).catch(console.error);

    return suiteRes.rows[0];
  };

  if (isAsync) {
    setImmediate(executeWork);
    return {
      test_suite_id: suiteId,
      request_id: requestId,
      status: 'queued',
      total_test_cases: totalCases,
      passed_test_cases: 0,
      is_async: true
    };
  } else {
    return await executeWork();
  }
}

// 3. Execute BATCH
async function runBatch({ requestId, userId, apiKeyId, items = [], isAsync = false }) {
  const batchId = idGen.batch();
  const totalItems = items.length;

  await db.query(
    `INSERT INTO batches (id, request_id, user_id, api_key_id, total_items, completed_items, passed_items, status, progress)
     VALUES ($1, $2, $3, $4, $5, 0, 0, 'queued', 0.0)`,
    [batchId, requestId, userId, apiKeyId || null, totalItems]
  );

  const batchItemRecords = [];
  for (let idx = 0; idx < totalItems; idx++) {
    const it = items[idx];
    const biId = idGen.batchItem();
    await db.query(
      `INSERT INTO batch_items (id, batch_id, item_index, language_id, source_code, total_test_cases, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'queued')`,
      [biId, batchId, idx, parseInt(it.language_id, 10), it.source_code, (it.test_cases?.length || 1)]
    );
    batchItemRecords.push({ id: biId, ...it, item_index: idx });
  }

  const executeBatchWork = async () => {
    await db.query(`UPDATE requests SET status = 'processing' WHERE id = $1`, [requestId]);
    await db.query(`UPDATE batches SET status = 'processing' WHERE id = $1`, [batchId]);

    let passedItemsCount = 0;
    let completedCount = 0;

    for (const bi of batchItemRecords) {
      try {
        let isPassed = false;
        let execTime = 0;
        let execMem = 0;
        let resultSummary = {};

        if (bi.test_cases && bi.test_cases.length > 0) {
          let passedTc = 0;
          for (const tc of bi.test_cases) {
            const res = await judge0.executeSubmission({
              source_code: bi.source_code,
              language_id: bi.language_id,
              stdin: tc.stdin,
              expected_output: tc.expected_output
            });
            if (res.status?.id === 3) passedTc++;
            execTime += (res.time ? parseFloat(res.time) : 0);
            if (res.memory && res.memory > execMem) execMem = parseFloat(res.memory);
          }
          isPassed = passedTc === bi.test_cases.length;
          resultSummary = { total_tc: bi.test_cases.length, passed_tc: passedTc };
        } else {
          const res = await judge0.executeSubmission({
            source_code: bi.source_code,
            language_id: bi.language_id,
            stdin: bi.stdin,
            expected_output: bi.expected_output
          });
          isPassed = res.status?.id === 3;
          execTime = res.time ? parseFloat(res.time) : 0;
          execMem = res.memory ? parseFloat(res.memory) : 0;
          resultSummary = { stdout: res.stdout, stderr: res.stderr, status: res.status?.description };
        }

        if (isPassed) passedItemsCount++;
        completedCount++;

        const progress = Math.round((completedCount / totalItems) * 100);

        await db.query(
          `UPDATE batch_items SET
            status = $1,
            passed_test_cases = $2,
            execution_time = $3,
            memory_used = $4,
            result = $5
          WHERE id = $6`,
          [isPassed ? 'passed' : 'failed', isPassed ? 1 : 0, execTime, execMem, JSON.stringify(resultSummary), bi.id]
        );

        await db.query(
          `UPDATE batches SET completed_items = $1, passed_items = $2, progress = $3 WHERE id = $4`,
          [completedCount, passedItemsCount, progress, batchId]
        );
      } catch (err) {
        completedCount++;
        await db.query(
          `UPDATE batch_items SET status = 'error', result = $1 WHERE id = $2`,
          [JSON.stringify({ error: err.message }), bi.id]
        );
      }
    }

    const finalBatchStatus = passedItemsCount === totalItems ? 'passed' : 'completed_with_failures';
    const batchRes = await db.query(
      `UPDATE batches SET status = $1, progress = 100.0, completed_at = NOW() WHERE id = $2 RETURNING *`,
      [finalBatchStatus, batchId]
    );

    await db.query(`UPDATE requests SET status = 'completed', completed_at = NOW() WHERE id = $1`, [requestId]);

    webhookService.dispatchWebhook(userId, 'batch.completed', {
      request_id: requestId,
      batch_id: batchId,
      total_items: totalItems,
      passed_items: passedItemsCount,
      status: finalBatchStatus
    }).catch(console.error);

    return batchRes.rows[0];
  };

  if (isAsync) {
    setImmediate(executeBatchWork);
    return {
      batch_id: batchId,
      request_id: requestId,
      status: 'queued',
      total_items: totalItems,
      completed_items: 0,
      progress: 0.0,
      is_async: true
    };
  } else {
    return await executeBatchWork();
  }
}

// Record analytics rollups
async function recordAggregateUsage(userId, apiKeyId, isSuccess, cpuTime, memoryKb, languageName, statusDesc) {
  try {
    const timeBucket = new Date();
    timeBucket.setMinutes(0, 0, 0); // truncate to hour

    await db.query(
      `INSERT INTO usage_aggregates (
        user_id, api_key_id, time_bucket, total_requests, successful_requests, failed_requests, total_cpu_time, total_memory_kb, language_counts, status_counts
      ) VALUES ($1, $2, $3, 1, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (user_id, api_key_id, time_bucket) DO UPDATE SET
        total_requests = usage_aggregates.total_requests + 1,
        successful_requests = usage_aggregates.successful_requests + $4,
        failed_requests = usage_aggregates.failed_requests + $5,
        total_cpu_time = usage_aggregates.total_cpu_time + $6,
        total_memory_kb = usage_aggregates.total_memory_kb + $7,
        language_counts = jsonb_set(
          usage_aggregates.language_counts,
          ARRAY[$10],
          to_jsonb(COALESCE((usage_aggregates.language_counts->>$10)::int, 0) + 1)
        ),
        status_counts = jsonb_set(
          usage_aggregates.status_counts,
          ARRAY[$11],
          to_jsonb(COALESCE((usage_aggregates.status_counts->>$11)::int, 0) + 1)
        )`,
      [
        userId,
        apiKeyId || null,
        timeBucket.toISOString(),
        isSuccess ? 1 : 0,
        isSuccess ? 0 : 1,
        cpuTime || 0,
        memoryKb || 0,
        JSON.stringify({ [languageName]: 1 }),
        JSON.stringify({ [statusDesc]: 1 }),
        languageName,
        statusDesc
      ]
    );
  } catch (err) {
    console.error('[Analytics Rollup] Error:', err.message);
  }
}

module.exports = {
  runSingle,
  runTestSuite,
  runBatch
};
