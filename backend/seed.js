const { initDb } = require('./db');
const bcrypt = require('bcryptjs');

async function seed() {
  console.log('Seeding database with initial data...');
  const db = await initDb();

  // 1. Create Organization: Acme Corp
  let org = db.prepare('SELECT id FROM organizations WHERE name = ?').get('Acme Corp');
  let orgId;
  if (!org) {
    const res = db.prepare('INSERT INTO organizations (name) VALUES (?)').run('Acme Corp');
    orgId = res.lastInsertRowid;
    console.log('✅ Created Organization: Acme Corp (ID: ' + orgId + ')');
  } else {
    orgId = org.id;
    console.log('ℹ️ Organization "Acme Corp" already exists (ID: ' + orgId + ')');
  }

  // 2. Create Organization Admin: admin@acme.com / password123
  let user = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@acme.com');
  if (!user) {
    const hash = bcrypt.hashSync('password123', 10);
    db.prepare('INSERT INTO users (email, password_hash, role, organization_id) VALUES (?, ?, ?, ?)').run(
      'admin@acme.com',
      hash,
      'admin',
      orgId
    );
    console.log('✅ Created Admin User: admin@acme.com (Password: password123)');
  } else {
    console.log('ℹ️ Admin User "admin@acme.com" already exists');
  }

  // 3. Create Feature Flags for Acme Corp
  const flags = [
    { key: 'dark_mode', enabled: 1 },
    { key: 'new_checkout_flow', enabled: 0 },
    { key: 'ai_assistant', enabled: 1 }
  ];

  for (const f of flags) {
    let flag = db.prepare('SELECT id FROM feature_flags WHERE feature_key = ? AND organization_id = ?').get(f.key, orgId);
    if (!flag) {
      db.prepare('INSERT INTO feature_flags (feature_key, is_enabled, organization_id) VALUES (?, ?, ?)').run(
        f.key,
        f.enabled,
        orgId
      );
      console.log(`✅ Created Feature Flag: ${f.key} (${f.enabled ? 'Enabled' : 'Disabled'})`);
    } else {
      console.log(`ℹ️ Feature Flag "${f.key}" already exists`);
    }
  }

  console.log('\n🎉 Seeding completed successfully!');
}

seed().catch(err => {
  console.error('Error seeding database:', err);
  process.exit(1);
});
