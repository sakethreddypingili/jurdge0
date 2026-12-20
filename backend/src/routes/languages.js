const express = require('express');
const judge0 = require('../services/judge0');

const router = express.Router();

/**
 * Get list of available programming languages
 */
router.get('/', async (req, res) => {
  try {
    const languages = await judge0.getLanguages();
    res.json({ languages });
  } catch (err) {
    console.error('[Languages] Error:', err);
    res.status(500).json({ error: 'Failed to retrieve languages' });
  }
});

module.exports = router;
