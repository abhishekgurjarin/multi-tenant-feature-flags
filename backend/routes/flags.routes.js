const express = require('express');
const { getDb } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/flags/check
 * Public endpoint — check if a feature is enabled for an organization.
 * Query params: org_name, feature_key
 */
router.get('/check', (req, res) => {
  const db = getDb();
  const { org_name, feature_key } = req.query;

  if (!org_name || !feature_key) {
    return res.status(400).json({ error: 'org_name and feature_key query params are required.' });
  }

  const org = db.prepare('SELECT id FROM organizations WHERE name = ?').get(org_name);
  if (!org) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  const flag = db.prepare(
    'SELECT is_enabled FROM feature_flags WHERE feature_key = ? AND organization_id = ?'
  ).get(feature_key, org.id);

  if (!flag) {
    return res.json({ org_name, feature_key, found: false, is_enabled: false });
  }

  res.json({
    org_name,
    feature_key,
    found: true,
    is_enabled: !!flag.is_enabled,
  });
});

// --- Protected routes below: require admin auth ---

/**
 * POST /api/flags
 * Create a feature flag for the admin's organization.
 * Body: { feature_key }
 */
router.post('/', authenticateToken, requireRole('admin'), (req, res) => {
  const db = getDb();
  const { feature_key } = req.body;
  const organization_id = req.user.organization_id;

  if (!feature_key || !feature_key.trim()) {
    return res.status(400).json({ error: 'feature_key is required.' });
  }

  const trimmedKey = feature_key.trim();

  // Check for duplicate within org
  const existing = db.prepare(
    'SELECT id FROM feature_flags WHERE feature_key = ? AND organization_id = ?'
  ).get(trimmedKey, organization_id);

  if (existing) {
    return res.status(409).json({ error: 'Feature flag with this key already exists for your organization.' });
  }

  const result = db.prepare(
    'INSERT INTO feature_flags (feature_key, is_enabled, organization_id) VALUES (?, 0, ?)'
  ).run(trimmedKey, organization_id);

  res.status(201).json({
    id: result.lastInsertRowid,
    feature_key: trimmedKey,
    is_enabled: false,
    organization_id,
  });
});

/**
 * GET /api/flags
 * List all feature flags for the admin's organization.
 */
router.get('/', authenticateToken, requireRole('admin'), (req, res) => {
  const db = getDb();
  const organization_id = req.user.organization_id;

  const flags = db.prepare(
    'SELECT * FROM feature_flags WHERE organization_id = ? ORDER BY created_at DESC'
  ).all(organization_id);

  // Convert is_enabled from integer to boolean for cleaner API
  const formatted = flags.map(f => ({ ...f, is_enabled: !!f.is_enabled }));

  res.json(formatted);
});

/**
 * PATCH /api/flags/:id
 * Toggle or set the enabled status of a feature flag.
 * Body: { is_enabled } (boolean)
 */
router.patch('/:id', authenticateToken, requireRole('admin'), (req, res) => {
  const db = getDb();
  const { id } = req.params;
  const { is_enabled } = req.body;
  const organization_id = req.user.organization_id;

  if (typeof is_enabled !== 'boolean') {
    return res.status(400).json({ error: 'is_enabled (boolean) is required.' });
  }

  // Ensure flag belongs to admin's org
  const flag = db.prepare(
    'SELECT * FROM feature_flags WHERE id = ? AND organization_id = ?'
  ).get(parseInt(id), organization_id);

  if (!flag) {
    return res.status(404).json({ error: 'Feature flag not found.' });
  }

  db.prepare(
    'UPDATE feature_flags SET is_enabled = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
  ).run(is_enabled ? 1 : 0, parseInt(id));

  res.json({
    ...flag,
    is_enabled,
    updated_at: new Date().toISOString(),
  });
});

/**
 * DELETE /api/flags/:id
 * Delete a feature flag.
 */
router.delete('/:id', authenticateToken, requireRole('admin'), (req, res) => {
  const db = getDb();
  const { id } = req.params;
  const organization_id = req.user.organization_id;

  // Ensure flag belongs to admin's org
  const flag = db.prepare(
    'SELECT * FROM feature_flags WHERE id = ? AND organization_id = ?'
  ).get(parseInt(id), organization_id);

  if (!flag) {
    return res.status(404).json({ error: 'Feature flag not found.' });
  }

  db.prepare('DELETE FROM feature_flags WHERE id = ?').run(parseInt(id));

  res.json({ message: 'Feature flag deleted successfully.' });
});

module.exports = router;
