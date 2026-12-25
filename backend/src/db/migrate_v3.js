const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const env = require('../config/env');

async function migrateV3() {
  const connectionString = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL is required.');
  }
  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('neon.tech') ? { rejectUnauthorized: true } : undefined,
  });
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'migration_v3_admin.sql'), 'utf8');
    console.log('[Migrate V3] Applying migration_v3_admin.sql...');
    await pool.query(sql);
    console.log('[Migrate V3] Applied successfully.');
  } finally {
    await pool.end();
  }
}

migrateV3().catch((err) => {
  console.error('[Migrate V3 Error]', err.message);
  process.exit(1);
});
