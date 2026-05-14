const express = require('express');

const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = express.Router();

function parseGrade(val) {
  const num = Number(val);
  if (Number.isNaN(num)) return null;
  if (num < 0 || num > 100) return null;
  return num;
}

async function getUserById(userId) {
  const [rows] = await pool.query(
    'SELECT id, full_name, email, role FROM users WHERE id = ?',
    [userId]
  );
  return rows[0] || null;
}

async function ensureScenarioExists(id) {
  if (id === null || id === undefined) return null;
  const [rows] = await pool.query(
    'SELECT id, title FROM scenarios WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

// Instructor creates a grade
router.post('/', auth, requireRole('instructor'), async (req, res) => {
  const { user_id, scenario_id, grade, feedback } = req.body || {};

  const targetUserId = parseInt(user_id, 10);
  if (Number.isNaN(targetUserId)) {
    return res.status(400).json({ error: 'user_id is required and must be a number' });
  }

  const gradeVal = parseGrade(grade);
  if (gradeVal === null) {
    return res.status(400).json({ error: 'grade must be between 0 and 100' });
  }

  let scenarioIdVal = null;
  if (scenario_id !== undefined && scenario_id !== null) {
    const parsed = parseInt(scenario_id, 10);
    if (Number.isNaN(parsed)) {
      return res.status(400).json({ error: 'scenario_id must be a number when provided' });
    }
    scenarioIdVal = parsed;
  }

  try {
    const targetUser = await getUserById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ error: 'Target user not found' });
    }
    if (targetUser.role !== 'user') {
      return res.status(400).json({ error: 'You can only grade learners (role=user)' });
    }

    if (scenarioIdVal !== null) {
      const scenario = await ensureScenarioExists(scenarioIdVal);
      if (!scenario) {
        return res.status(404).json({ error: 'Scenario not found' });
      }
    }

    const [insertResult] = await pool.query(
      `INSERT INTO grades (instructor_id, user_id, scenario_id, grade, feedback, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [req.user.id, targetUserId, scenarioIdVal, gradeVal, feedback || null]
    );

    const [gradeRows] = await pool.query(
      `SELECT id, instructor_id, user_id, scenario_id, grade, feedback, created_at, updated_at
       FROM grades
       WHERE id = ?`,
      [insertResult.insertId]
    );

    return res.status(201).json({ grade: gradeRows[0] });
  } catch (err) {
    console.error('Create grade error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Learner views their own grades
router.get('/me', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         g.id,
         g.grade,
         g.feedback,
         g.scenario_id,
         g.created_at,
         g.updated_at,
         s.title AS scenario_title,
         instr.full_name AS instructor_name,
         instr.email AS instructor_email
       FROM grades g
       LEFT JOIN scenarios s ON s.id = g.scenario_id
       JOIN users instr ON instr.id = g.instructor_id
       WHERE g.user_id = ?
       ORDER BY g.created_at DESC`,
      [req.user.id]
    );

    return res.json({ grades: rows });
  } catch (err) {
    console.error('List my grades error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Instructor views grades they have given
router.get('/given', auth, requireRole('instructor'), async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         g.id,
         g.grade,
         g.feedback,
         g.scenario_id,
         g.user_id,
         g.created_at,
         g.updated_at,
         s.title AS scenario_title,
         u.full_name AS user_name,
         u.email AS user_email
       FROM grades g
       LEFT JOIN scenarios s ON s.id = g.scenario_id
       JOIN users u ON u.id = g.user_id
       WHERE g.instructor_id = ?
       ORDER BY g.created_at DESC`,
      [req.user.id]
    );

    return res.json({ grades: rows });
  } catch (err) {
    console.error('List given grades error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Instructor views a specific learner's grades
router.get('/user/:id', auth, requireRole('instructor'), async (req, res) => {
  const targetId = parseInt(req.params.id, 10);
  if (Number.isNaN(targetId)) {
    return res.status(400).json({ error: 'Invalid user id' });
  }

  try {
    const targetUser = await getUserById(targetId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [rows] = await pool.query(
      `SELECT
         g.id,
         g.grade,
         g.feedback,
         g.scenario_id,
         g.user_id,
         g.created_at,
         g.updated_at,
         s.title AS scenario_title,
         instr.full_name AS instructor_name,
         instr.email AS instructor_email
       FROM grades g
       LEFT JOIN scenarios s ON s.id = g.scenario_id
       JOIN users instr ON instr.id = g.instructor_id
       WHERE g.user_id = ?
       ORDER BY g.created_at DESC`,
      [targetId]
    );

    return res.json({ user: targetUser, grades: rows });
  } catch (err) {
    console.error('View user grades error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;