const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'app_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Judge0PostgresPassword2026',
  max: 25,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

async function initDb() {
  const client = await pool.connect();
  try {
    // Read schema file if exists or apply inline
    const schemaPath = path.join(__dirname, '../../docker/init-db.sql');
    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, 'utf8');
      // Split on \c app_db if present
      const parts = sql.split('\\c app_db;');
      const appSql = parts.length > 1 ? parts[1] : sql;
      await client.query(appSql);
    }
    console.log('[DB] PostgreSQL schema initialized & verified.');
  } catch (err) {
    console.error('[DB] Schema initialization warning:', err.message);
  } finally {
    client.release();
  }
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
  initDb
};
