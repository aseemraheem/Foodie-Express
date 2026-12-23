const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { calculateTotals, round2 } = require('../utils/pricing');

const router = express.Router();
router.use(requireAuth);

const addItemSchema = z.object({
  food_item_id: z.string().uuid('Invalid food item ID'),
  quantity: z.number().int().min(1).max(50).default(1),
  special_instructions: z.string().trim().max(255).optional().default(''),
  replace_cart: z.boolean().optional().default(false),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(0).max(50),
  special_instructions: z.string().trim().max(255).optional(),
});

async function buildCartResponse(userId, promoCode = '') {
  const { rows } = await query(
    `SELECT ci.id, ci.food_item_id, ci.quantity, ci.special_instructions,
            fi.name, fi.description, fi.price::float AS unit_price,
            fi.original_price::float AS original_price, fi.image_url, fi.is_available,
            fi.restaurant_id, r.name AS restaurant_name, r.slug AS restaurant_slug,
            r.image_url AS restaurant_image, r.delivery_fee::float AS restaurant_delivery_fee,
            r.min_order_amount::float AS min_order_amount, r.delivery_time_min, r.delivery_time_max,
            r.is_open AS restaurant_is_open
     FROM cart_items ci
     INNER JOIN food_items fi ON fi.id = ci.food_item_id
     INNER JOIN restaurants r ON r.id = fi.restaurant_id
     WHERE ci.user_id = $1
     ORDER BY ci.created_at ASC`,
    [userId]
  );

  const items = rows.map((row) => ({
    ...row,
    line_total: round2(Number(row.unit_price) * Number(row.quantity)),
  }));

  const restaurant = items.length > 0
    ? {
        id: items[0].restaurant_id,
        name: items[0].restaurant_name,
        slug: items[0].restaurant_slug,
        image_url: items[0].restaurant_image,
        delivery_fee: items[0].restaurant_delivery_fee,
        min_order_amount: items[0].min_order_amount,
        delivery_time_min: items[0].delivery_time_min,
        delivery_time_max: items[0].delivery_time_max,
        is_open: items[0].restaurant_is_open,
      }
    : null;

  const summary = calculateTotals({
    items,
    baseDeliveryFee: restaurant ? restaurant.delivery_fee : 0,
    promoCode,
  });

  const itemCount = items.reduce((sum, i) => sum + Number(i.quantity), 0);

  return { items, restaurant, item_count: itemCount, summary };
}

// GET /api/cart?promo=CODE
router.get('/', async (req, res, next) => {
  try {
    const promo = String(req.query.promo || '').trim();
    const cart = await buildCartResponse(req.user.id, promo);
    return res.json(cart);
  } catch (err) {
    return next(err);
  }
});

// POST /api/cart/items
router.post('/items', async (req, res, next) => {
  try {
    const data = addItemSchema.parse(req.body);

    const itemRes = await query(
      `SELECT fi.id, fi.restaurant_id, fi.is_available, r.name AS restaurant_name, r.is_open
       FROM food_items fi
       INNER JOIN restaurants r ON r.id = fi.restaurant_id
       WHERE fi.id = $1 LIMIT 1`,
      [data.food_item_id]
    );
    if (itemRes.rows.length === 0) {
      return res.status(404).json({ error: 'Food item not found.' });
    }
    const target = itemRes.rows[0];
    if (!target.is_available) {
      return res.status(400).json({ error: 'This item is currently unavailable.' });
    }
    if (!target.is_open) {
      return res.status(400).json({ error: `${target.restaurant_name} is currently closed.` });
    }

    // Enforce single-restaurant cart (Foodpanda standard UX)
    const existingRes = await query(
      `SELECT fi.restaurant_id, r.name AS restaurant_name
       FROM cart_items ci
       INNER JOIN food_items fi ON fi.id = ci.food_item_id
       INNER JOIN restaurants r ON r.id = fi.restaurant_id
       WHERE ci.user_id = $1 LIMIT 1`,
      [req.user.id]
    );
    if (existingRes.rows.length > 0 && existingRes.rows[0].restaurant_id !== target.restaurant_id) {
      if (!data.replace_cart) {
        return res.status(409).json({
          code: 'DIFFERENT_RESTAURANT',
          error: `Your cart has items from ${existingRes.rows[0].restaurant_name}. Clear cart to order from ${target.restaurant_name}?`,
          current_restaurant: existingRes.rows[0].restaurant_name,
          new_restaurant: target.restaurant_name,
        });
      }
      await query(`DELETE FROM cart_items WHERE user_id = $1`, [req.user.id]);
    }

    await query(
      `INSERT INTO cart_items (user_id, food_item_id, quantity, special_instructions)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, food_item_id) DO UPDATE SET
         quantity = LEAST(50, cart_items.quantity + EXCLUDED.quantity),
         special_instructions = CASE WHEN EXCLUDED.special_instructions <> '' THEN EXCLUDED.special_instructions ELSE cart_items.special_instructions END`,
      [req.user.id, data.food_item_id, data.quantity, data.special_instructions]
    );

    const cart = await buildCartResponse(req.user.id);
    return res.status(201).json(cart);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/cart/items/:id
router.patch('/items/:id', async (req, res, next) => {
  try {
    const data = updateItemSchema.parse(req.body);
    if (data.quantity <= 0) {
      await query(`DELETE FROM cart_items WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
    } else {
      const updated = await query(
        `UPDATE cart_items
         SET quantity = $1,
             special_instructions = COALESCE($2, special_instructions)
         WHERE id = $3 AND user_id = $4
         RETURNING id`,
        [data.quantity, data.special_instructions ?? null, req.params.id, req.user.id]
      );
      if (updated.rows.length === 0) {
        return res.status(404).json({ error: 'Cart item not found.' });
      }
    }
    const cart = await buildCartResponse(req.user.id);
    return res.json(cart);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/cart/items/:id
router.delete('/items/:id', async (req, res, next) => {
  try {
    await query(`DELETE FROM cart_items WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
    const cart = await buildCartResponse(req.user.id);
    return res.json(cart);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/cart
router.delete('/', async (req, res, next) => {
  try {
    await query(`DELETE FROM cart_items WHERE user_id = $1`, [req.user.id]);
    const cart = await buildCartResponse(req.user.id);
    return res.json(cart);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
