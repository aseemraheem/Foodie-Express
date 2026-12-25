const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const env = require('../config/env');

async function migrateV2() {
  const connectionString = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL is required.');
  }
  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('neon.tech') ? { rejectUnauthorized: true } : undefined,
  });
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'migration_v2_location.sql'), 'utf8');
    console.log('[Migrate V2] Applying migration_v2_location.sql...');
    await pool.query(sql);
    console.log('[Migrate V2] Applied successfully.');
  } finally {
    await pool.end();
  }
}

migrateV2().catch((err) => {
  console.error('[Migrate V2 Error]', err.message);
  process.exit(1);
});
