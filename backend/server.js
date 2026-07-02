const express = require('express');
const cors = require('cors');
const config = require('./config');
const { initDb } = require('./db');

const authRoutes = require('./routes/auth.routes');
const orgRoutes = require('./routes/org.routes');
const flagsRoutes = require('./routes/flags.routes');

async function startServer() {
  // Initialize database (async — loads WASM SQLite)
  await initDb();

  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Request logging
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
    next();
  });

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/organizations', orgRoutes);
  app.use('/api/flags', flagsRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  // Global error handler
  app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  app.listen(config.PORT, () => {
    console.log(`Feature Flags API server running on http://localhost:${config.PORT}`);
    console.log(`Super Admin: ${config.SUPER_ADMIN_EMAIL}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
