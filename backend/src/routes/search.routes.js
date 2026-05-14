const express = require('express');

const auth = require('../middleware/auth');
const { searchAll } = require('../services/search.service');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }
  if (query.length > 100) {
    return res.status(400).json({ error: 'Query must be 100 characters or less' });
  }

  try {
    const results = await searchAll(query);
    return res.json({ results });
  } catch (err) {
    console.error('Search error:', err);
    return res.status(500).json({ error: 'Search service unavailable' });
  }
});

module.exports = router;
