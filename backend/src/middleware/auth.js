const { verifyToken } = require('../utils/jwt');
const { query } = require('../config/db');

async function extractUser(req) {
  let token = '';
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.query && typeof req.query.token === 'string') {
    // Allow token query param solely for EventSource SSE streams (which cannot set custom headers)
    token = req.query.token.trim();
  }
  if (!token) return null;

  const payload = verifyToken(token);
  const { rows } = await query(
    `SELECT id, full_name, email, phone, role, avatar_url, is_active, created_at
     FROM users WHERE id = $1 LIMIT 1`,
    [payload.sub]
  );
  if (rows.length === 0 || !rows[0].is_active) return null;
  return rows[0];
}

async function requireAuth(req, res, next) {
  try {
    const user = await extractUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

async function requireAdmin(req, res, next) {
  try {
    const user = await extractUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: Administrator access required.' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

module.exports = { requireAuth, requireAdmin };
