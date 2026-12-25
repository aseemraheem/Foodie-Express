const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const reviewSchema = z.object({
  order_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(600).optional().default(''),
});

// GET /api/reviews/:restaurantId
router.get('/:restaurantId', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT rv.id, rv.rating, rv.comment, rv.is_verified_purchase, rv.created_at,
              u.full_name AS customer_name
       FROM reviews rv
       INNER JOIN users u ON u.id = rv.user_id
       WHERE rv.restaurant_id = $1
       ORDER BY rv.created_at DESC
       LIMIT 50`,
      [req.params.restaurantId]
    );
    return res.json({ reviews: rows });
  } catch (err) {
    return next(err);
  }
});

// POST /api/reviews — only allowed for the customer's Delivered order
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const data = reviewSchema.parse(req.body);
    const created = await withTransaction(async (client) => {
      const ordRes = await client.query(
        `SELECT id, restaurant_id, branch_id, status FROM orders WHERE id=$1 AND user_id=$2 LIMIT 1`,
        [data.order_id, req.user.id]
      );
      if (ordRes.rows.length === 0) {
        const e = new Error('Order not found.');
        e.statusCode = 404;
        throw e;
      }
      const ord = ordRes.rows[0];
      if (ord.status !== 'Delivered') {
        const e = new Error('You can review an order once it has been delivered.');
        e.statusCode = 400;
        throw e;
      }

      const rvRes = await client.query(
        `INSERT INTO reviews (user_id, restaurant_id, branch_id, order_id, rating, comment, is_verified_purchase)
         VALUES ($1,$2,$3,$4,$5,$6,TRUE)
         ON CONFLICT (user_id, order_id) DO UPDATE SET rating=EXCLUDED.rating, comment=EXCLUDED.comment
         RETURNING *`,
        [req.user.id, ord.restaurant_id, ord.branch_id, ord.id, data.rating, data.comment]
      );

      // Recompute honest restaurant rating from verified reviews
      await client.query(
        `UPDATE restaurants r
         SET rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE restaurant_id = r.id), 0),
             review_count = (SELECT COUNT(*)::int FROM reviews WHERE restaurant_id = r.id)
         WHERE r.id = $1`,
        [ord.restaurant_id]
      );

      return rvRes.rows[0];
    });
    return res.status(201).json({ review: created });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
