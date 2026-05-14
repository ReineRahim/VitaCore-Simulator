const express = require('express');

const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = express.Router();

const LIMIT_STUDENTS = 200;

async function getConversationById(id) {
  const [rows] = await pool.query(
    `SELECT
       c.id,
       c.user_id,
       c.instructor_id,
       c.created_at,
       c.updated_at,
       u.full_name AS user_name,
       u.email AS user_email,
       i.full_name AS instructor_name,
       i.email AS instructor_email
     FROM conversations c
     JOIN users u ON u.id = c.user_id
     JOIN users i ON i.id = c.instructor_id
     WHERE c.id = ?`,
    [id]
  );
  return rows[0] || null;
}

function mapConversation(row, requesterRole) {
  const counterpart =
    requesterRole === 'instructor'
      ? { id: row.user_id, name: row.user_name, email: row.user_email, role: 'user' }
      : { id: row.instructor_id, name: row.instructor_name, email: row.instructor_email, role: 'instructor' };

  return {
    id: row.id,
    user_id: row.user_id,
    instructor_id: row.instructor_id,
    updated_at: row.updated_at,
    created_at: row.created_at,
    counterpart,
    last_message: row.last_message,
    last_message_at: row.last_message_at,
  };
}

// List instructors
router.get('/instructors', auth, async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, full_name, email FROM users WHERE role = ? ORDER BY full_name ASC',
      ['instructor']
    );
    return res.json({ instructors: rows });
  } catch (err) {
    console.error('List instructors error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// List students
router.get('/students', auth, requireRole('instructor'), async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, full_name, email
       FROM users
       WHERE role = 'user'
       ORDER BY full_name ASC
       LIMIT ?`,
      [LIMIT_STUDENTS]
    );
    return res.json({ students: rows });
  } catch (err) {
    console.error('List students error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Create or return an existing conversation
router.post('/conversations', auth, async (req, res) => {
  const { instructor_id, user_id } = req.body || {};
  const requesterRole = req.user.role;

  let resolvedUserId;
  let resolvedInstructorId;

  if (requesterRole === 'user') {
    resolvedUserId = req.user.id;
    resolvedInstructorId = parseInt(instructor_id, 10);
    if (Number.isNaN(resolvedInstructorId)) {
      return res.status(400).json({ error: 'instructor_id is required for learners' });
    }
  } else if (requesterRole === 'instructor') {
    resolvedInstructorId = req.user.id;
    resolvedUserId = parseInt(user_id, 10);
    if (Number.isNaN(resolvedUserId)) {
      return res.status(400).json({ error: 'user_id is required for instructors' });
    }
  } else {
    return res.status(400).json({ error: 'Unsupported role' });
  }

  try {
    const [userRows] = await pool.query(
      'SELECT id, role FROM users WHERE id = ?',
      [resolvedUserId]
    );
    const [instRows] = await pool.query(
      'SELECT id, role FROM users WHERE id = ?',
      [resolvedInstructorId]
    );

    if (userRows.length === 0 || userRows[0].role !== 'user') {
      return res.status(400).json({ error: 'Learner not found' });
    }
    if (instRows.length === 0 || instRows[0].role !== 'instructor') {
      return res.status(400).json({ error: 'Instructor not found' });
    }

    // relies on UNIQUE KEY (user_id, instructor_id)
    await pool.query(
      `INSERT INTO conversations (user_id, instructor_id, created_at, updated_at)
       VALUES (?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE updated_at = NOW()`,
      [resolvedUserId, resolvedInstructorId]
    );

    const [convoRows] = await pool.query(
      `SELECT id
       FROM conversations
       WHERE user_id = ? AND instructor_id = ?`,
      [resolvedUserId, resolvedInstructorId]
    );

    const convo = await getConversationById(convoRows[0].id);
    return res.status(201).json({ conversation: mapConversation(convo, requesterRole) });
  } catch (err) {
    console.error('Create conversation error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// List conversations
router.get('/conversations', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         c.id,
         c.user_id,
         c.instructor_id,
         c.created_at,
         c.updated_at,
         u.full_name AS user_name,
         u.email AS user_email,
         i.full_name AS instructor_name,
         i.email AS instructor_email,
         (
           SELECT m.message_text
           FROM messages m
           WHERE m.conversation_id = c.id
           ORDER BY m.created_at DESC
           LIMIT 1
         ) AS last_message,
         (
           SELECT m.created_at
           FROM messages m
           WHERE m.conversation_id = c.id
           ORDER BY m.created_at DESC
           LIMIT 1
         ) AS last_message_at
       FROM conversations c
       JOIN users u ON u.id = c.user_id
       JOIN users i ON i.id = c.instructor_id
       WHERE c.user_id = ? OR c.instructor_id = ?
       ORDER BY COALESCE(last_message_at, c.updated_at) DESC`,
      [req.user.id, req.user.id]
    );

    return res.json({
      conversations: rows.map((row) => mapConversation(row, req.user.role)),
    });
  } catch (err) {
    console.error('List conversations error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Get messages for a conversation
router.get('/conversations/:id', auth, async (req, res) => {
  const convoId = parseInt(req.params.id, 10);
  if (Number.isNaN(convoId)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }

  try {
    const convo = await getConversationById(convoId);
    if (!convo) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const [rows] = await pool.query(
      `SELECT m.id,
              m.sender_id,
              m.message_text,
              m.created_at,
              u.full_name AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = ?
       ORDER BY m.created_at ASC`,
      [convoId]
    );

    return res.json({
      conversation: mapConversation(convo, req.user.role),
      messages: rows.map((m) => ({
        id: m.id,
        sender_id: m.sender_id,
        sender_name: m.sender_name,
        message_text: m.message_text,
        created_at: m.created_at,
        is_mine: m.sender_id === req.user.id,
      })),
    });
  } catch (err) {
    console.error('Get conversation messages error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Send a message
router.post('/conversations/:id/messages', auth, async (req, res) => {
  const convoId = parseInt(req.params.id, 10);
  if (Number.isNaN(convoId)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }

  const messageText = (req.body?.message_text || '').trim();
  if (!messageText) {
    return res.status(400).json({ error: 'message_text is required' });
  }

  try {
    const convo = await getConversationById(convoId);
    if (!convo) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const [insertResult] = await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, message_text, created_at)
       VALUES (?, ?, ?, NOW())`,
      [convoId, req.user.id, messageText]
    );

    await pool.query(
      'UPDATE conversations SET updated_at = NOW() WHERE id = ?',
      [convoId]
    );

    const [rows] = await pool.query(
      `SELECT id, conversation_id, sender_id, message_text, created_at
       FROM messages
       WHERE id = ?`,
      [insertResult.insertId]
    );

    const message = rows[0];

    return res.status(201).json({
      message: {
        ...message,
        is_mine: true,
        sender_name: req.user.email,
      },
    });
  } catch (err) {
    console.error('Send message error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;