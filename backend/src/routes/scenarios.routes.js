const express = require('express');

const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { initializeUserProgress } = require('../services/progressInit.service');
const { unlockEligibleScenarios } = require('../services/unlock.service');
const { getOrIssueCertificate } = require('../services/certificates.service');

const router = express.Router();

// List scenarios with user progress for the authenticated user
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         s.id,
         s.level_id,
         s.title,
         s.description,
         s.difficulty,
         s.estimated_minutes,
         s.content_json,
         l.title AS level_title,
         l.description AS level_description,
         l.order_num AS level_order,
         COALESCE(usp.status, 'locked') AS status,
         COALESCE(usp.best_score, 0) AS best_score
       FROM scenarios s
       JOIN levels l ON l.id = s.level_id
       LEFT JOIN user_scenario_progress usp
         ON usp.scenario_id = s.id
        AND usp.user_id = ?
       ORDER BY l.order_num ASC, s.id ASC`,
      [req.user.id]
    );

    return res.json({ scenarios: rows || [] });
  } catch (err) {
    console.error('List scenarios error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Get scenario details with access control; only return content_json when unlocked/completed
router.get('/:id', auth, async (req, res) => {
  const scenarioId = parseInt(req.params.id, 10);
  if (Number.isNaN(scenarioId)) {
    return res.status(400).json({ error: 'Invalid scenario id' });
  }

  try {
    const [scenarioRows] = await pool.query(
      `SELECT id, level_id, title, description, difficulty, estimated_minutes, is_active, content_json
       FROM scenarios
       WHERE id = ?`,
      [scenarioId]
    );

    if (scenarioRows.length === 0) {
      return res.status(404).json({ error: 'Scenario not found' });
    }

    const scenario = scenarioRows[0];
    if (scenario.is_active === false || scenario.is_active === 0) {
      return res.status(403).json({ error: 'Scenario inactive' });
    }

    await pool.query(
      `INSERT INTO user_scenario_progress (user_id, scenario_id, status)
       VALUES (?, ?, 'locked')
       ON DUPLICATE KEY UPDATE user_id = user_id`,
      [req.user.id, scenarioId]
    );

    const [progressRows] = await pool.query(
      `SELECT status, best_score, last_attempt_at, completed_at
       FROM user_scenario_progress
       WHERE user_id = ? AND scenario_id = ?`,
      [req.user.id, scenarioId]
    );

    if (progressRows.length === 0) {
      return res.status(500).json({ error: 'Progress not initialized' });
    }

    const progress = progressRows[0];

    if (progress.status === 'locked') {
      return res.status(403).json({ error: 'Scenario locked' });
    }

    return res.json({ scenario, progress });
  } catch (err) {
    console.error('Get scenario error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Mark scenario as started (updates last_attempt_at). Does not unlock locked scenarios.
router.post('/:id/start', auth, async (req, res) => {
  const scenarioId = parseInt(req.params.id, 10);
  if (Number.isNaN(scenarioId)) {
    return res.status(400).json({ error: 'Invalid scenario id' });
  }

  try {
    const [scenarioRows] = await pool.query('SELECT id FROM scenarios WHERE id = ?', [scenarioId]);
    if (scenarioRows.length === 0) {
      return res.status(404).json({ error: 'Scenario not found' });
    }

    await initializeUserProgress(req.user.id);

    const [progressRows] = await pool.query(
      'SELECT status FROM user_scenario_progress WHERE user_id = ? AND scenario_id = ?',
      [req.user.id, scenarioId]
    );

    if (progressRows.length === 0) {
      return res.status(500).json({ error: 'Progress not initialized' });
    }

    const currentStatus = progressRows[0].status;
    if (currentStatus === 'locked') {
      return res.status(403).json({ error: 'Scenario is locked' });
    }

    const nextStatus = currentStatus === 'completed' ? 'completed' : 'unlocked';

    await pool.query(
      `UPDATE user_scenario_progress
       SET status = ?,
           last_attempt_at = NOW()
       WHERE user_id = ? AND scenario_id = ?`,
      [nextStatus, req.user.id, scenarioId]
    );

    const [progressUpdateRows] = await pool.query(
      `SELECT user_id, scenario_id, status, best_score, last_attempt_at, completed_at
       FROM user_scenario_progress
       WHERE user_id = ? AND scenario_id = ?`,
      [req.user.id, scenarioId]
    );

    return res.json({ progress: progressUpdateRows[0] });
  } catch (err) {
    console.error('Start scenario error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Mark scenario as completed and update best_score; also unlock newly eligible scenarios
router.post('/:id/complete', auth, async (req, res) => {
  const scenarioId = parseInt(req.params.id, 10);
  if (Number.isNaN(scenarioId)) {
    return res.status(400).json({ error: 'Invalid scenario id' });
  }

  const scoreRaw = req.body && req.body.score;
  const score = scoreRaw === undefined || scoreRaw === null ? 0 : Number(scoreRaw);
  if (Number.isNaN(score)) {
    return res.status(400).json({ error: 'score must be a number' });
  }

  const client = await pool.getConnection();
  let transactionStarted = false;

  try {
    const [scenarioRows] = await client.query('SELECT id FROM scenarios WHERE id = ?', [scenarioId]);
    if (scenarioRows.length === 0) {
      client.release();
      return res.status(404).json({ error: 'Scenario not found' });
    }

    await client.query('BEGIN');
    transactionStarted = true;

    await initializeUserProgress(req.user.id, client);

    const [progressRows] = await client.query(
      'SELECT status, best_score FROM user_scenario_progress WHERE user_id = ? AND scenario_id = ?',
      [req.user.id, scenarioId]
    );

    if (progressRows.length === 0) {
      throw new Error('Progress not initialized');
    }

    const { status: currentStatus } = progressRows[0];
    if (currentStatus === 'locked') {
      throw new Error('Scenario is locked');
    }

    await client.query(
      `UPDATE user_scenario_progress
       SET status = 'completed',
           best_score = GREATEST(best_score, ?),
           last_attempt_at = NOW(),
           completed_at = NOW()
       WHERE user_id = ? AND scenario_id = ?`,
      [score, req.user.id, scenarioId]
    );

    const [completedRows] = await client.query(
      `SELECT user_id, scenario_id, status, best_score, last_attempt_at, completed_at
       FROM user_scenario_progress
       WHERE user_id = ? AND scenario_id = ?`,
      [req.user.id, scenarioId]
    );

    const unlockedIds = await unlockEligibleScenarios(req.user.id, client);

    try {
      await getOrIssueCertificate(req.user.id, client);
    } catch (certErr) {
      console.error('Certificate issue error (ignored):', certErr);
    }

    await client.query('COMMIT');

    return res.json({ completed: true, progress: completedRows[0], unlocked_scenarios: unlockedIds });
  } catch (err) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackErr) {
        console.error('Rollback error after complete failure:', rollbackErr);
      }
    }

    if (err.message === 'Scenario is locked') {
      return res.status(403).json({ error: err.message });
    }
    if (err.message === 'Progress not initialized') {
      return res.status(500).json({ error: err.message });
    }

    console.error('Complete scenario error:', err);
    return res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

module.exports = router;
