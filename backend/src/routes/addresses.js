const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  street_address: z.string().trim().min(4, 'Street address is required').max(255),
  apartment: z.string().trim().max(80).optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(100),
  postal_code: z.string().trim().max(20).optional().default(''),
  delivery_instructions: z.string().trim().max(255).optional().default(''),
  is_default: z.boolean().optional().default(false),
});

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, label, street_address, apartment, city, postal_code, delivery_instructions, is_default, created_at
       FROM addresses WHERE user_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [req.user.id]
    );
    return res.json({ addresses: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = addressSchema.parse(req.body);
    const created = await withTransaction(async (client) => {
      const existing = await client.query(`SELECT COUNT(*)::int AS cnt FROM addresses WHERE user_id = $1`, [req.user.id]);
      const shouldBeDefault = data.is_default || existing.rows[0].cnt === 0;
      if (shouldBeDefault) {
        await client.query(`UPDATE addresses SET is_default = FALSE WHERE user_id = $1`, [req.user.id]);
      }
      const { rows } = await client.query(
        `INSERT INTO addresses (user_id, label, street_address, apartment, city, postal_code, delivery_instructions, is_default)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         RETURNING id, label, street_address, apartment, city, postal_code, delivery_instructions, is_default, created_at`,
        [req.user.id, data.label, data.street_address, data.apartment, data.city, data.postal_code, data.delivery_instructions, shouldBeDefault]
      );
      return rows[0];
    });
    return res.status(201).json({ address: created });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = addressSchema.parse(req.body);
    const updated = await withTransaction(async (client) => {
      if (data.is_default) {
        await client.query(`UPDATE addresses SET is_default = FALSE WHERE user_id = $1`, [req.user.id]);
      }
      const { rows } = await client.query(
        `UPDATE addresses
         SET label=$1, street_address=$2, apartment=$3, city=$4, postal_code=$5,
             delivery_instructions=$6, is_default=CASE WHEN $7 THEN TRUE ELSE is_default END
         WHERE id=$8 AND user_id=$9
         RETURNING id, label, street_address, apartment, city, postal_code, delivery_instructions, is_default, created_at`,
        [data.label, data.street_address, data.apartment, data.city, data.postal_code, data.delivery_instructions, data.is_default, req.params.id, req.user.id]
      );
      return rows[0];
    });
    if (!updated) return res.status(404).json({ error: 'Address not found.' });
    return res.json({ address: updated });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/default', async (req, res, next) => {
  try {
    const updated = await withTransaction(async (client) => {
      const check = await client.query(`SELECT id FROM addresses WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
      if (check.rows.length === 0) return null;
      await client.query(`UPDATE addresses SET is_default = FALSE WHERE user_id = $1`, [req.user.id]);
      const { rows } = await client.query(
        `UPDATE addresses SET is_default = TRUE WHERE id = $1 AND user_id = $2
         RETURNING id, label, street_address, apartment, city, postal_code, delivery_instructions, is_default, created_at`,
        [req.params.id, req.user.id]
      );
      return rows[0];
    });
    if (!updated) return res.status(404).json({ error: 'Address not found.' });
    return res.json({ address: updated });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query(`DELETE FROM addresses WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Address not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
