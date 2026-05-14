const express = require('express');

const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  const userId = req.user.id;

  try {
    // Fetch user basic info
    const [userRows] = await pool.query(
      `SELECT id, full_name, email, role, created_at
       FROM users
       WHERE id = ?`,
      [userId]
    );

    const user = userRows[0];

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === 'instructor') {
      const [
        [studentCountRows],
        [convoCountRows],
        [gradesCountRows],
        [messagesCountRows],
        [recentMessagesRows],
        [recentGradesRows],
      ] = await Promise.all([
        pool.query(`SELECT COUNT(*) AS total_students FROM users WHERE role = 'user'`),
        pool.query(`SELECT COUNT(*) AS conversations FROM conversations WHERE instructor_id = ?`, [userId]),
        pool.query(`SELECT COUNT(*) AS grades_given FROM grades WHERE instructor_id = ?`, [userId]),
        pool.query(
          `SELECT COUNT(*) AS messages_last_7d
           FROM messages m
           JOIN conversations c ON c.id = m.conversation_id
           WHERE c.instructor_id = ?
             AND m.created_at >= NOW() - INTERVAL 7 DAY`,
          [userId]
        ),
        pool.query(
          `SELECT m.id, m.message_text, m.created_at,
                  m.sender_id,
                  u.full_name AS sender_name,
                  c.user_id,
                  stu.full_name AS student_name
           FROM messages m
           JOIN conversations c ON c.id = m.conversation_id
           JOIN users u ON u.id = m.sender_id
           JOIN users stu ON stu.id = c.user_id
           WHERE c.instructor_id = ?
           ORDER BY m.created_at DESC
           LIMIT 5`,
          [userId]
        ),
        pool.query(
          `SELECT g.id, g.grade, g.feedback, g.created_at,
                  g.user_id,
                  u.full_name AS user_name,
                  s.title AS scenario_title
           FROM grades g
           JOIN users u ON u.id = g.user_id
           LEFT JOIN scenarios s ON s.id = g.scenario_id
           WHERE g.instructor_id = ?
           ORDER BY g.created_at DESC
           LIMIT 5`,
          [userId]
        ),
      ]);

      return res.json({
        user,
        counts: {
          total_scenarios: 0,
          completed_scenarios: 0,
          unlocked_scenarios: 0,
          locked_scenarios: 0,
        },
        scores: {
          average_best_score: 0,
          overall_progress_percent: 0,
        },
        instructor_summary: {
          total_students: Number(studentCountRows[0]?.total_students || 0),
          conversations: Number(convoCountRows[0]?.conversations || 0),
          grades_given: Number(gradesCountRows[0]?.grades_given || 0),
          messages_last_7d: Number(messagesCountRows[0]?.messages_last_7d || 0),
        },
        recent_messages: recentMessagesRows,
        recent_grades: recentGradesRows,
      });
    }

    // Counts
    const [countsRows] = await pool.query(
      `SELECT
         COUNT(s.id) AS total_scenarios,
         SUM(CASE WHEN usp.status = 'completed' THEN 1 ELSE 0 END) AS completed_scenarios,
         SUM(CASE WHEN usp.status IN ('unlocked','completed') THEN 1 ELSE 0 END) AS unlocked_scenarios
       FROM scenarios s
       LEFT JOIN user_scenario_progress usp
         ON usp.scenario_id = s.id
        AND usp.user_id = ?`,
      [userId]
    );

    const counts = countsRows[0] || {};
    const total_scenarios = Number(counts.total_scenarios || 0);
    const completed_scenarios = Number(counts.completed_scenarios || 0);
    const unlocked_scenarios = Number(counts.unlocked_scenarios || 0);
    const locked_scenarios = Math.max(0, total_scenarios - unlocked_scenarios);
    const overall_progress_percent =
      total_scenarios > 0
        ? Math.round((completed_scenarios / total_scenarios) * 100)
        : 0;

    // Scores
    const [scoresRows] = await pool.query(
      `SELECT COALESCE(ROUND(AVG(best_score)), 0) AS average_best_score
       FROM user_scenario_progress
       WHERE user_id = ?`,
      [userId]
    );

    const average_best_score = Number(scoresRows[0]?.average_best_score || 0);

    // Recent attempts
    const [attemptRows] = await pool.query(
      `SELECT a.id, a.scenario_id, a.score, a.passed, a.time_seconds, a.created_at, s.title AS scenario_title
       FROM attempts a
       JOIN scenarios s ON s.id = a.scenario_id
       WHERE a.user_id = ?
       ORDER BY a.created_at DESC
       LIMIT 5`,
      [userId]
    );

    // Certificate
    const [certRows] = await pool.query(
      `SELECT id, certificate_code, final_score, pdf_url, issued_at
       FROM certificates
       WHERE user_id = ?
       LIMIT 1`,
      [userId]
    );

    return res.json({
      user,
      counts: {
        total_scenarios,
        completed_scenarios,
        unlocked_scenarios,
        locked_scenarios,
      },
      scores: {
        average_best_score,
        overall_progress_percent,
      },
      recent_attempts: attemptRows,
      certificate: certRows[0] || null,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;