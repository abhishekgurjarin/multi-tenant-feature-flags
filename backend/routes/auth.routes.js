const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { getDb } = require('../db');

const router = express.Router();

/**
 * POST /api/auth/super-admin/login
 * Login with static super admin credentials.
 */
router.post('/super-admin/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  if (email !== config.SUPER_ADMIN_EMAIL || password !== config.SUPER_ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = jwt.sign(
    { role: 'superadmin', email },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );

  res.json({ token, role: 'superadmin', email });
});

/**
 * POST /api/auth/admin/signup
 * Register a new organization admin.
 * Body: { email, password, organization_id }
 */
router.post('/admin/signup', (req, res) => {
  const db = getDb();
  const { email, password, organization_id } = req.body;

  if (!email || !password || !organization_id) {
    return res.status(400).json({ error: 'Email, password, and organization_id are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  // Verify organization exists
  const org = db.prepare('SELECT id FROM organizations WHERE id = ?').get(organization_id);
  if (!org) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  // Check if email already exists
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existingUser) {
    return res.status(409).json({ error: 'Email already registered.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);

  const result = db.prepare(
    'INSERT INTO users (email, password_hash, role, organization_id) VALUES (?, ?, ?, ?)'
  ).run(email, passwordHash, 'admin', organization_id);

  const token = jwt.sign(
    { id: result.lastInsertRowid, role: 'admin', email, organization_id },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );

  res.status(201).json({ token, role: 'admin', email, organization_id });
});

/**
 * POST /api/auth/admin/login
 * Login as organization admin.
 * Body: { email, password }
 */
router.post('/admin/login', (req, res) => {
  const db = getDb();
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND role = ?').get(email, 'admin');
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const validPassword = bcrypt.compareSync(password, user.password_hash);
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = jwt.sign(
    { id: user.id, role: 'admin', email: user.email, organization_id: user.organization_id },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );

  res.json({ token, role: 'admin', email: user.email, organization_id: user.organization_id });
});

module.exports = router;
