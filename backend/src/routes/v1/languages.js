const express = require('express');
const judge0 = require('../../services/judge0');
const { successResponse, errorResponse, listResponse } = require('../../utils/response');

const router = express.Router();

/**
 * List Supported Languages
 */
router.get('/', async (req, res) => {
  try {
    const languages = await judge0.getLanguages();
    return listResponse(res, languages);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Get Specific Language Limits & Status
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const languages = await judge0.getLanguages();
    const lang = languages.find(l => l.id === parseInt(id, 10));

    if (!lang) return errorResponse(res, 'NOT_FOUND', 'Language not found', 404);

    return successResponse(res, {
      ...lang,
      limits: {
        max_cpu_time_limit: 15.0,
        max_memory_limit_kb: 512000,
        max_stack_limit_kb: 128000
      },
      status: 'AVAILABLE'
    });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
