const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const judge0 = require('../services/judge0');

const router = express.Router();

// Require authentication for all submission routes
router.use(authenticate);

/**
 * Create and execute a code submission
 */
router.post('/', async (req, res) => {
  try {
    const { source_code, language_id, stdin, expected_output, cpu_time_limit, memory_limit } = req.body;

    if (!source_code || !language_id) {
      return res.status(400).json({ error: 'source_code and language_id are required' });
    }

    // Resolve language name from Judge0
    const languages = await judge0.getLanguages();
    const langObj = languages.find(l => l.id === parseInt(language_id, 10));
    const languageName = langObj ? langObj.name : `Language #${language_id}`;

    // 1. Create initial application submission record
    const insertRes = await db.query(
      `INSERT INTO submissions (
        user_id, api_key_id, language_id, language_name, source_code, stdin, expected_output, status_id, status_description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, created_at`,
      [
        req.user.id,
        req.apiKeyId || null,
        parseInt(language_id, 10),
        languageName,
        source_code,
        stdin || null,
        expected_output || null,
        1, // In Queue
        'In Queue'
      ]
    );

    const submissionId = insertRes.rows[0].id;

    // 2. Dispatch to Judge0
    try {
      const judgeResult = await judge0.executeSubmission({
        source_code,
        language_id,
        stdin,
        expected_output,
        cpu_time_limit,
        memory_limit
      });

      const token = judgeResult.token || null;
      const statusId = judgeResult.status ? judgeResult.status.id : 3;
      const statusDesc = judgeResult.status ? judgeResult.status.description : 'Completed';
      const stdout = judgeResult.stdout || null;
      const stderr = judgeResult.stderr || null;
      const compileOutput = judgeResult.compile_output || null;
      const message = judgeResult.message || null;
      const executionTime = judgeResult.time ? parseFloat(judgeResult.time) : null;
      const memoryUsed = judgeResult.memory ? parseFloat(judgeResult.memory) : null;
      const exitCode = judgeResult.exit_code !== undefined ? judgeResult.exit_code : null;

      // 3. Update application submission record in PostgreSQL
      const updateRes = await db.query(
        `UPDATE submissions SET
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
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $11
        RETURNING *`,
        [
          token,
          statusId,
          statusDesc,
          stdout,
          stderr,
          compileOutput,
          message,
          executionTime,
          memoryUsed,
          exitCode,
          submissionId
        ]
      );

      return res.status(201).json({
        submission: updateRes.rows[0],
        judge0_raw: judgeResult
      });
    } catch (judgeErr) {
      // Record failed execution
      await db.query(
        `UPDATE submissions SET
          status_id = 13, -- Internal Error
          status_description = 'Execution Failed',
          stderr = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2`,
        [judgeErr.message, submissionId]
      );

      return res.status(502).json({
        error: 'Execution failed',
        details: judgeErr.message,
        submission_id: submissionId
      });
    }
  } catch (err) {
    console.error('[Submissions] Post error:', err);
    res.status(500).json({ error: 'Server error processing submission' });
  }
});

/**
 * List submissions for the authenticated user with server-side pagination & filtering
 */
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const offset = (page - 1) * limit;

    const { status_id, language_id } = req.query;

    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    if (status_id) {
      params.push(parseInt(status_id, 10));
      conditions.push(`status_id = $${params.length}`);
    }

    if (language_id) {
      params.push(parseInt(language_id, 10));
      conditions.push(`language_id = $${params.length}`);
    }

    const whereClause = conditions.join(' AND ');

    // Total count query
    const countRes = await db.query(
      `SELECT COUNT(*) FROM submissions WHERE ${whereClause}`,
      params
    );
    const totalCount = parseInt(countRes.rows[0].count, 10);
    const totalPages = Math.ceil(totalCount / limit) || 1;

    // Submissions query
    params.push(limit, offset);
    const listRes = await db.query(
      `SELECT 
        id, user_id, api_key_id, judge0_token, language_id, language_name,
        status_id, status_description, execution_time, memory_used, exit_code,
        created_at, updated_at
       FROM submissions 
       WHERE ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      submissions: listRes.rows,
      pagination: {
        page,
        limit,
        total_items: totalCount,
        total_pages: totalPages,
        has_next: page < totalPages,
        has_prev: page > 1
      }
    });
  } catch (err) {
    console.error('[Submissions] List error:', err);
    res.status(500).json({ error: 'Server error retrieving submissions' });
  }
});

/**
 * Get detailed submission by ID with strict ownership validation
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      'SELECT * FROM submissions WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    const submission = result.rows[0];

    // Enforce ownership
    if (submission.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied: You do not own this submission' });
    }

    res.json({ submission });
  } catch (err) {
    console.error('[Submissions] Get by id error:', err);
    res.status(500).json({ error: 'Server error retrieving submission' });
  }
});

module.exports = router;
