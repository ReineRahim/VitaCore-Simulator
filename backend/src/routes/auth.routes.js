const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const pool = require('../db/pool');
const auth = require('../middleware/auth');
const { initializeUserProgress } = require('../services/progressInit.service');

const router = express.Router();

const normalizeEmail = (email = '') => email.trim().toLowerCase();
const ALLOWED_ROLES = ['user', 'instructor'];

// POST /api/auth/register - Create new user account with password hashing
router.post('/register', async (req, res) => {
  const { full_name, email, password, role } = req.body || {};

  if (!full_name || !email || !password) {
    return res.status(400).json({ error: 'full_name, email, and password are required' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const normalizedRole = (role || 'user').toLowerCase();
  if (!ALLOWED_ROLES.includes(normalizedRole)) {
    return res.status(400).json({ error: 'role must be user or instructor' });
  }

  const normalizedEmail = normalizeEmail(email);

  const client = await pool.getConnection();
  let transactionStarted = false;

  try {
    const [existingRows] = await client.query(
      'SELECT id FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (existingRows.length > 0) {
      return res.status(409).json({ error: 'Email already in use' });
    }

    await client.beginTransaction();
    transactionStarted = true;

    const passwordHash = await bcrypt.hash(password, 10);

    const [insertResult] = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [full_name, normalizedEmail, passwordHash, normalizedRole]
    );

    const userId = insertResult.insertId;

    const [userRows] = await client.query(
      `SELECT id, full_name, email, role, created_at
       FROM users
       WHERE id = ?`,
      [userId]
    );

    const user = userRows[0];

    if (normalizedRole === 'user') {
      await initializeUserProgress(user.id, client);
    }

    await client.commit();

    return res.status(201).json({ user });
  } catch (err) {
    if (transactionStarted) {
      try {
        await client.rollback();
      } catch (rollbackErr) {
        console.error('Rollback error after register failure:', rollbackErr);
      }
    }
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// POST /api/auth/login - Authenticate user and return JWT token
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const normalizedEmail = normalizeEmail(email);

  try {
    const [rows] = await pool.query(
      'SELECT id, full_name, email, password_hash, role FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = rows[0];
    const passwordMatches = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/me - Return current authenticated user info (requires valid JWT token)
router.get('/me', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, full_name, email, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;