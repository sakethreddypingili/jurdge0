const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../db');
const idGen = require('../../utils/id');
const { hashSecret } = require('../../utils/crypto');
const { requireAuth, JWT_SECRET } = require('../../middleware/auth');
const { successResponse, errorResponse, listResponse } = require('../../utils/response');

const router = express.Router();

/**
 * Register User
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, company } = req.body;

    if (!email || !password || !name) {
      return errorResponse(res, 'INVALID_INPUT', 'Name, email, and password are required.', 400);
    }

    if (password.length < 6) {
      return errorResponse(res, 'PASSWORD_TOO_SHORT', 'Password must be at least 6 characters.', 400);
    }

    const emailNorm = email.trim().toLowerCase();
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [emailNorm]);
    if (existing.rows.length > 0) {
      return errorResponse(res, 'EMAIL_EXISTS', 'Email is already registered.', 409);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userId = idGen.user();

    const insertRes = await db.query(
      `INSERT INTO users (id, email, password_hash, name, company)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, company, role, created_at`,
      [userId, emailNorm, passwordHash, name.trim(), company || '']
    );

    const user = insertRes.rows[0];
    const sessionId = idGen.session();
    const token = jwt.sign({ id: user.id, email: user.email, session_id: sessionId }, JWT_SECRET, { expiresIn: '7d' });
    const tokenHash = hashSecret(token);

    await db.query(
      `INSERT INTO user_sessions (id, user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '7 days')`,
      [sessionId, user.id, tokenHash, req.ip, req.headers['user-agent'] || '']
    );

    return successResponse(res, {
      user,
      token,
      session_id: sessionId
    }, {}, 201);
  } catch (err) {
    console.error('[Auth] Register Error:', err);
    return errorResponse(res, 'SERVER_ERROR', 'Registration failed.', 500);
  }
});

/**
 * Login User
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return errorResponse(res, 'INVALID_INPUT', 'Email and password are required.', 400);
    }

    const emailNorm = email.trim().toLowerCase();
    const result = await db.query('SELECT * FROM users WHERE email = $1', [emailNorm]);

    if (result.rows.length === 0) {
      return errorResponse(res, 'INVALID_CREDENTIALS', 'Invalid email or password.', 401);
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return errorResponse(res, 'INVALID_CREDENTIALS', 'Invalid email or password.', 401);
    }

    const sessionId = idGen.session();
    const token = jwt.sign({ id: user.id, email: user.email, session_id: sessionId }, JWT_SECRET, { expiresIn: '7d' });
    const tokenHash = hashSecret(token);

    await db.query(
      `INSERT INTO user_sessions (id, user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '7 days')`,
      [sessionId, user.id, tokenHash, req.ip, req.headers['user-agent'] || '']
    );

    return successResponse(res, {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        company: user.company,
        role: user.role,
        created_at: user.created_at
      },
      token,
      session_id: sessionId
    });
  } catch (err) {
    console.error('[Auth] Login Error:', err);
    return errorResponse(res, 'SERVER_ERROR', 'Login failed.', 500);
  }
});

/**
 * Get Profile
 */
router.get('/me', requireAuth('profile:read'), async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, email, name, company, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) return errorResponse(res, 'NOT_FOUND', 'User not found', 404);
    return successResponse(res, { user: result.rows[0] });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Logout
 */
router.post('/logout', requireAuth(), async (req, res) => {
  try {
    const authHeader = req.headers['authorization'] || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const tokenHash = hashSecret(token);
      await db.query('DELETE FROM user_sessions WHERE token_hash = $1', [tokenHash]);
    }
    return successResponse(res, { message: 'Logged out successfully.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * List Active Sessions
 */
router.get('/sessions', requireAuth(), async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, ip_address, user_agent, last_active_at, created_at, expires_at
       FROM user_sessions
       WHERE user_id = $1 AND expires_at > NOW()
       ORDER BY last_active_at DESC`,
      [req.user.id]
    );
    return listResponse(res, result.rows);
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Revoke Session
 */
router.delete('/sessions/:id', requireAuth(), async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM user_sessions WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    return successResponse(res, { message: 'Session revoked.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Revoke All Sessions
 */
router.delete('/sessions', requireAuth(), async (req, res) => {
  try {
    await db.query('DELETE FROM user_sessions WHERE user_id = $1', [req.user.id]);
    return successResponse(res, { message: 'All active sessions terminated.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

/**
 * Change Password
 */
router.post('/change-password', requireAuth(), async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password || new_password.length < 6) {
      return errorResponse(res, 'INVALID_INPUT', 'Current and valid new password required.', 400);
    }

    const userRes = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const isMatch = await bcrypt.compare(current_password, userRes.rows[0].password_hash);
    if (!isMatch) {
      return errorResponse(res, 'INVALID_PASSWORD', 'Incorrect current password.', 400);
    }

    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(new_password, salt);
    await db.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, req.user.id]);

    return successResponse(res, { message: 'Password updated successfully.' });
  } catch (err) {
    return errorResponse(res, 'SERVER_ERROR', err.message, 500);
  }
});

module.exports = router;
