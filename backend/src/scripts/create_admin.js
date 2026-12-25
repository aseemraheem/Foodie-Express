// Secure CLI utility to create or promote an admin account (never hardcodes passwords)
// Usage:
//   $env:ADMIN_EMAIL="owner@yourdomain.com"
//   $env:ADMIN_PASSWORD="YourStrongPassword!"
//   $env:ADMIN_NAME="Store Owner"
//   node src/scripts/create_admin.js

const { query, pool } = require('../config/db');
const { hashPassword } = require('../utils/password');

async function main() {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const fullName = String(process.env.ADMIN_NAME || 'Foodie Express Owner').trim();

  if (!email || !email.includes('@')) {
    throw new Error('Set ADMIN_EMAIL environment variable to a valid email address.');
  }
  if (password.length < 8) {
    throw new Error('Set ADMIN_PASSWORD environment variable (minimum 8 characters).');
  }

  const hash = hashPassword(password);
  const { rows } = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
     VALUES ($1, $2, '', $3, 'admin', TRUE)
     ON CONFLICT (email) DO UPDATE SET
       full_name = EXCLUDED.full_name,
       password_hash = EXCLUDED.password_hash,
       role = 'admin',
       is_active = TRUE
     RETURNING id, full_name, email, role, created_at`,
    [fullName, email, hash]
  );

  console.log('[Create Admin] Admin account ready:', rows[0]);
}

main()
  .catch((err) => {
    console.error('[Create Admin Error]', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
