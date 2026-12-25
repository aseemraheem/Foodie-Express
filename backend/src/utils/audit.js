const { query } = require('../config/db');

async function logAdminAction(clientOrDb, { admin, action, entityType, entityId, details = {} }) {
  const runner = clientOrDb && clientOrDb.query ? clientOrDb : { query };
  await runner.query(
    `INSERT INTO admin_audit_logs (admin_id, admin_email, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      admin?.id || null,
      admin?.email || 'system',
      String(action),
      String(entityType),
      String(entityId),
      JSON.stringify(details || {}),
    ]
  );
}

async function createNotification(clientOrDb, { userId, orderId = null, title, message, type = 'order_status' }) {
  const runner = clientOrDb && clientOrDb.query ? clientOrDb : { query };
  const { rows } = await runner.query(
    `INSERT INTO notifications (user_id, order_id, title, message, type)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userId, orderId, String(title).slice(0, 140), String(message), String(type).slice(0, 40)]
  );
  return rows[0];
}

module.exports = { logAdminAction, createNotification };
