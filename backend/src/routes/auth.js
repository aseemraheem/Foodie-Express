const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(180),
  phone: z.string().trim().max(30).optional().default(''),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().default(''),
});

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase();

    const existing = await query(`SELECT id FROM users WHERE email = $1 LIMIT 1`, [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = hashPassword(data.password);
    const { rows } = await query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'customer')
       RETURNING id, full_name, email, phone, role, avatar_url, created_at`,
      [data.full_name, email, data.phone, passwordHash]
    );
    const user = rows[0];
    const token = signToken(user);
    return res.status(201).json({ user, token });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase();

    const { rows } = await query(
      `SELECT id, full_name, email, phone, password_hash, role, avatar_url, is_active, created_at
       FROM users WHERE email = $1 LIMIT 1`,
      [email]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const userRow = rows[0];
    if (!userRow.is_active) {
      return res.status(403).json({ error: 'This account has been deactivated. Contact support.' });
    }
    const ok = verifyPassword(data.password, userRow.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { password_hash: _ignored, is_active: _active, ...user } = userRow;
    const token = signToken(user);
    return res.json({ user, token });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user });
});

router.put('/me', requireAuth, async (req, res, next) => {
  try {
    const data = profileSchema.parse(req.body);
    const { rows } = await query(
      `UPDATE users SET full_name = $1, phone = $2 WHERE id = $3
       RETURNING id, full_name, email, phone, role, avatar_url, created_at`,
      [data.full_name, data.phone, req.user.id]
    );
    return res.json({ user: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  return res.json({ message: 'Logged out successfully.' });
});

module.exports = router;
