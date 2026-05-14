const express = require('express');

const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { initializeUserProgress } = require('../services/progressInit.service');
const { unlockEligibleScenarios } = require('../services/unlock.service');
const { getOrIssueCertificate } = require('../services/certificates.service');

const router = express.Router();

// GET /api/attempts?scenario_id=&limit=
router.get('/', auth, async (req, res) => {
  const scenarioIdParam = req.query.scenario_id;
  const limitParam = parseInt(req.query.limit, 10);
  const limit = Number.isNaN(limitParam) ? 50 : Math.min(Math.max(limitParam, 1), 200);

  const values = [req.user.id];
  let where = 'user_id = ?';

  if (scenarioIdParam !== undefined) {
    const scenarioId = parseInt(scenarioIdParam, 10);
    if (Number.isNaN(scenarioId)) {
      return res.status(400).json({ error: 'Invalid scenario_id' });
    }
    values.push(scenarioId);
    where += ' AND scenario_id = ?';
  }

  values.push(limit);

  try {
    const [rows] = await pool.query(
      `SELECT id, user_id, scenario_id, score, passed, time_seconds, details_json, created_at
       FROM attempts
       WHERE ${where}
       ORDER BY created_at DESC
       LIMIT ?`,
      values
    );

    return res.json({ attempts: rows });
  } catch (err) {
    console.error('List attempts error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/attempts
router.post('/', auth, async (req, res) => {
  const { scenario_id, score, passed, time_seconds, details_json } = req.body || {};

  const scenarioId = parseInt(scenario_id, 10);
  if (Number.isNaN(scenarioId)) {
    return res.status(400).json({ error: 'scenario_id is required and must be a number' });
  }

  const numericScore = Number(score);
  if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
    return res.status(400).json({ error: 'score must be a number between 0 and 100' });
  }

  let timeSecondsVal = null;
  if (time_seconds !== undefined && time_seconds !== null) {
    const t = parseInt(time_seconds, 10);
    if (Number.isNaN(t) || t < 0) {
      return res.status(400).json({ error: 'time_seconds must be a non-negative integer' });
    }
    timeSecondsVal = t;
  }

  let detailsJsonVal = {};
  if (details_json !== undefined && details_json !== null) {
    if (typeof details_json !== 'object') {
      return res.status(400).json({ error: 'details_json must be an object' });
    }
    detailsJsonVal = details_json;
  }

  const client = await pool.getConnection();
  let transactionStarted = false;

  try {
    const [scenarioRows] = await client.query(
      'SELECT id, content_json FROM scenarios WHERE id = ?',
      [scenarioId]
    );

    if (scenarioRows.length === 0) {
      return res.status(404).json({ error: 'Scenario not found' });
    }

    await client.beginTransaction();
    transactionStarted = true;

    await initializeUserProgress(req.user.id, client);

    const [progressRows] = await client.query(
      'SELECT status, best_score FROM user_scenario_progress WHERE user_id = ? AND scenario_id = ?',
      [req.user.id, scenarioId]
    );

    if (progressRows.length === 0) {
      throw new Error('Progress not initialized');
    }

    if (progressRows[0].status === 'locked') {
      throw new Error('Scenario is locked');
    }

    let contentJson = scenarioRows[0].content_json;

    if (typeof contentJson === 'string') {
      try {
        contentJson = JSON.parse(contentJson);
      } catch {
        contentJson = {};
      }
    }

    const passScore = Number((contentJson || {}).pass_score ?? 70);
    const passedFlag = typeof passed === 'boolean' ? passed : numericScore >= passScore;

    const [insertResult] = await client.query(
      `INSERT INTO attempts (user_id, scenario_id, score, passed, time_seconds, details_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        scenarioId,
        numericScore,
        passedFlag,
        timeSecondsVal,
        JSON.stringify(detailsJsonVal)
      ]
    );

    const attemptId = insertResult.insertId;

    await client.query(
      `UPDATE user_scenario_progress
       SET last_attempt_at = NOW(),
           best_score = GREATEST(best_score, ?),
           status = CASE WHEN ? THEN 'completed' ELSE status END,
           completed_at = CASE
             WHEN ? THEN COALESCE(completed_at, NOW())
             ELSE completed_at
           END
       WHERE user_id = ? AND scenario_id = ?`,
      [numericScore, passedFlag, passedFlag, req.user.id, scenarioId]
    );

    const [updatedProgressRows] = await client.query(
      `SELECT status, best_score, completed_at, last_attempt_at
       FROM user_scenario_progress
       WHERE user_id = ? AND scenario_id = ?`,
      [req.user.id, scenarioId]
    );

    let unlockedIds = [];
    if (passedFlag) {
      unlockedIds = await unlockEligibleScenarios(req.user.id, client);
      try {
        await getOrIssueCertificate(req.user.id, client);
      } catch (certErr) {
        console.error('Certificate issue error (ignored):', certErr);
      }
    }

    const [attemptRows] = await client.query(
      `SELECT id, user_id, scenario_id, score, passed, time_seconds, details_json, created_at
       FROM attempts
       WHERE id = ?`,
      [attemptId]
    );

    await client.commit();

    return res.status(201).json({
      attempt: attemptRows[0],
      progress_updated: true,
      unlocked_scenarios: unlockedIds,
      progress: updatedProgressRows[0] || null,
    });
  } catch (err) {
    if (transactionStarted) {
      try {
        await client.rollback();
      } catch (rollbackErr) {
        console.error('Rollback error after attempt failure:', rollbackErr);
      }
    }

    if (err.message === 'Scenario is locked') {
      return res.status(403).json({ error: err.message });
    }

    if (err.message === 'Progress not initialized') {
      return res.status(500).json({ error: err.message });
    }

    console.error('Create attempt error:', err);
    return res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

module.exports = router;