const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const env = require('../config/env');

async function migrate() {
  const connectionString = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL is required to run migrations.');
  }

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('neon.tech') ? { rejectUnauthorized: true } : undefined,
  });

  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    console.log('[Migrate] Applying schema.sql to PostgreSQL...');
    await pool.query(sql);
    console.log('[Migrate] Schema applied successfully.');
  } finally {
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error('[Migrate Error]', err.message);
  process.exit(1);
});
