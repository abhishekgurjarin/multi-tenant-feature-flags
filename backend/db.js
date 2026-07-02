const initSqlJs = require('sql.js');
const fs = require('fs');
const config = require('./config');

/**
 * Thin wrapper around sql.js that mimics the better-sqlite3 API.
 * This lets route files use the familiar .prepare().get() / .all() / .run() pattern.
 */
class Database {
  constructor(sqlDb, dbPath) {
    this._db = sqlDb;
    this._dbPath = dbPath;
  }

  /**
   * Returns an object with .get(...params), .all(...params), .run(...params)
   * matching the better-sqlite3 prepared statement API.
   */
  prepare(sql) {
    const db = this._db;
    const save = () => this._save();

    return {
      get(...params) {
        const stmt = db.prepare(sql);
        if (params.length) stmt.bind(params);
        let result = undefined;
        if (stmt.step()) {
          result = stmt.getAsObject();
        }
        stmt.free();
        return result;
      },

      all(...params) {
        const stmt = db.prepare(sql);
        if (params.length) stmt.bind(params);
        const results = [];
        while (stmt.step()) {
          results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
      },

      run(...params) {
        db.run(sql, params);
        const lastId = db.exec("SELECT last_insert_rowid()");
        const lastInsertRowid = lastId.length > 0 ? lastId[0].values[0][0] : 0;
        const changes = db.getRowsModified();
        save();
        return { lastInsertRowid, changes };
      },
    };
  }

  exec(sql) {
    this._db.exec(sql);
    this._save();
  }

  pragma(str) {
    try {
      this._db.exec(`PRAGMA ${str}`);
    } catch (e) {
      // Some pragmas may not be supported in sql.js — silently ignore
    }
  }

  _save() {
    const data = this._db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(this._dbPath, buffer);
  }
}

// ---- Module state ----
let dbInstance = null;

/**
 * Initialize the database. Must be called once at startup (async).
 */
async function initDb() {
  const SQL = await initSqlJs();

  let sqlDb;
  if (fs.existsSync(config.DB_PATH)) {
    const fileBuffer = fs.readFileSync(config.DB_PATH);
    sqlDb = new SQL.Database(fileBuffer);
  } else {
    sqlDb = new SQL.Database();
  }

  dbInstance = new Database(sqlDb, config.DB_PATH);

  // Enable foreign keys
  dbInstance.pragma('foreign_keys = ON');

  // Create schema
  dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL UNIQUE,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      email           TEXT NOT NULL UNIQUE,
      password_hash   TEXT NOT NULL,
      role            TEXT NOT NULL CHECK(role IN ('admin')),
      organization_id INTEGER NOT NULL,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS feature_flags (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      feature_key     TEXT NOT NULL,
      is_enabled      INTEGER DEFAULT 0,
      organization_id INTEGER NOT NULL,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(feature_key, organization_id),
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    );
  `);

  console.log('Database initialized at', config.DB_PATH);
  return dbInstance;
}

/**
 * Get the initialized database instance.
 * Call this inside route handlers (after initDb has completed).
 */
function getDb() {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return dbInstance;
}

module.exports = { initDb, getDb };
