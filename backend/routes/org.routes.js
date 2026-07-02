const express = require('express');
const { getDb } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// All routes require super admin auth
router.use(authenticateToken, requireRole('superadmin'));

/**
 * POST /api/organizations
 * Create a new organization.
 * Body: { name }
 */
router.post('/', (req, res) => {
  const db = getDb();
  const { name } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Organization name is required.' });
  }

  const trimmedName = name.trim();

  // Check for duplicate
  const existing = db.prepare('SELECT id FROM organizations WHERE name = ?').get(trimmedName);
  if (existing) {
    return res.status(409).json({ error: 'Organization with this name already exists.' });
  }

  const result = db.prepare('INSERT INTO organizations (name) VALUES (?)').run(trimmedName);

  res.status(201).json({
    id: result.lastInsertRowid,
    name: trimmedName,
  });
});

/**
 * GET /api/organizations
 * List all organizations.
 */
router.get('/', (req, res) => {
  const db = getDb();
  const orgs = db.prepare('SELECT * FROM organizations ORDER BY created_at DESC').all();
  res.json(orgs);
});

module.exports = router;
