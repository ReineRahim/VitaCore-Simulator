const express = require('express');

const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/levels - list levels with user progress summary
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         l.id,
         l.title,
         l.description,
         l.order_num,
         COUNT(s.id) AS total_scenarios,
         SUM(CASE WHEN usp.status = 'completed' THEN 1 ELSE 0 END) AS completed_scenarios,
         SUM(CASE WHEN usp.status IN ('unlocked','completed') THEN 1 ELSE 0 END) AS unlocked_scenarios,
         CASE
           WHEN COUNT(s.id) > 0
             THEN ROUND(SUM(CASE WHEN usp.status = 'completed' THEN 1 ELSE 0 END) / COUNT(s.id) * 100)
           ELSE 0
         END AS progress_percent
       FROM levels l
       LEFT JOIN scenarios s ON s.level_id = l.id
       LEFT JOIN user_scenario_progress usp
         ON usp.scenario_id = s.id AND usp.user_id = ?
       GROUP BY l.id, l.title, l.description, l.order_num
       ORDER BY l.order_num ASC`,
      [req.user.id]
    );

    return res.json({ levels: rows });
  } catch (err) {
    console.error('List levels error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/levels/:id/scenarios - list scenarios in a level with user progress
router.get('/:id/scenarios', auth, async (req, res) => {
  const levelId = parseInt(req.params.id, 10);
  if (Number.isNaN(levelId)) {
    return res.status(400).json({ error: 'Invalid level id' });
  }

  try {
    const [levelRows] = await pool.query(
      'SELECT id FROM levels WHERE id = ?',
      [levelId]
    );

    if (levelRows.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }

    const [rows] = await pool.query(
      `SELECT
         s.id,
         s.title,
         s.description,
         s.difficulty,
         s.estimated_minutes,
         s.is_active,
         COALESCE(usp.status, 'locked') AS status,
         COALESCE(usp.best_score, 0) AS best_score,
         usp.last_attempt_at,
         usp.completed_at
       FROM scenarios s
       LEFT JOIN user_scenario_progress usp
         ON usp.scenario_id = s.id AND usp.user_id = ?
       WHERE s.level_id = ?
       ORDER BY s.id ASC`,
      [req.user.id, levelId]
    );

    return res.json({ scenarios: rows });
  } catch (err) {
    console.error('List level scenarios error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;