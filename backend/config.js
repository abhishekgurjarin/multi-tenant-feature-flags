const path = require('path');

module.exports = {
  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'feature-flags-jwt-secret-key-2024',
  JWT_EXPIRES_IN: '24h',

  // Super Admin static credentials
  SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL || 'superadmin@system.com',
  SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin123!',

  // Database
  DB_PATH: path.join(__dirname, 'database.sqlite'),

  // Server
  PORT: process.env.PORT || 3000,
};
