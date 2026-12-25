const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { calculateTotals, round2 } = require('../utils/pricing');
const { haversineKm, calculateDistanceDeliveryFee } = require('../utils/geo');

const router = express.Router();
router.use(requireAuth);

const customizationOptionSchema = z.object({
  group_name: z.string().trim().min(1).max(80),
  option_name: z.string().trim().min(1).max(80),
  price_delta: z.number().default(0),
});

const addItemSchema = z.object({
  food_item_id: z.string().uuid('Invalid food item ID'),
  branch_id: z.string().uuid().nullable().optional(),
  quantity: z.number().int().min(1).max(50).default(1),
  special_instructions: z.string().trim().max(255).optional().default(''),
  selected_customizations: z.array(customizationOptionSchema).optional().default([]),
  replace_cart: z.boolean().optional().default(false),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(0).max(50),
  special_instructions: z.string().trim().max(255).optional(),
});

// Verify selected customizations against authoritative DB options (prevent price tampering)
async function validateCustomizations(foodItemId, submitted) {
  if (!Array.isArray(submitted) || submitted.length === 0) {
    return { verified: [], customizationPrice: 0 };
  }
  const { rows: groups } = await query(
    `SELECT group_name, options FROM menu_customizations WHERE food_item_id = $1`,
    [foodItemId]
  );
  const verified = [];
  let totalDelta = 0;

  for (const sel of submitted) {
    const grp = groups.find((g) => g.group_name === sel.group_name);
    if (!grp) continue;
    const opts = Array.isArray(grp.options) ? grp.options : [];
    const opt = opts.find((o) => o.name === sel.option_name);
    if (!opt) continue;
    const delta = Number(opt.price_delta || 0);
    verified.push({
      group_name: grp.group_name,
      option_name: opt.name,
      price_delta: delta,
    });
    totalDelta += delta;
  }
  return { verified, customizationPrice: round2(totalDelta) };
}

async function buildCartResponse(userId, { promoCode = '', lat = null, lng = null } = {}) {
  const { rows } = await query(
    `SELECT ci.id, ci.food_item_id, ci.branch_id, ci.quantity, ci.special_instructions,
            ci.selected_customizations, ci.customization_price::float AS customization_price,
            fi.name, fi.description, fi.price::float AS unit_price,
            fi.original_price::float AS original_price, fi.image_url, fi.is_available,
            fi.restaurant_id, r.name AS restaurant_name, r.slug AS restaurant_slug,
            r.image_url AS restaurant_image, r.delivery_fee::float AS restaurant_delivery_fee,
            r.min_order_amount::float AS min_order_amount, r.delivery_time_min, r.delivery_time_max,
            r.is_open AS restaurant_is_open, r.city AS restaurant_city
     FROM cart_items ci
     INNER JOIN food_items fi ON fi.id = ci.food_item_id
     INNER JOIN restaurants r ON r.id = fi.restaurant_id
     WHERE ci.user_id = $1
     ORDER BY ci.created_at ASC`,
    [userId]
  );

  const items = rows.map((row) => {
    const unitTotal = Math.max(0, Number(row.unit_price) + Number(row.customization_price || 0));
    return {
      ...row,
      selected_customizations: Array.isArray(row.selected_customizations) ? row.selected_customizations : [],
      effective_unit_price: round2(unitTotal),
      line_total: round2(unitTotal * Number(row.quantity)),
    };
  });

  let branch = null;
  let distanceKm = null;
  let isDeliverable = true;
  let dynamicDeliveryFee = items.length > 0 ? items[0].restaurant_delivery_fee : 0;

  if (items.length > 0) {
    const branchId = items[0].branch_id;
    const bRes = branchId
      ? await query(`SELECT * FROM restaurant_branches WHERE id = $1 LIMIT 1`, [branchId])
      : await query(
          `SELECT * FROM restaurant_branches WHERE restaurant_id = $1 ORDER BY is_primary DESC LIMIT 1`,
          [items[0].restaurant_id]
        );

    if (bRes.rows.length > 0) {
      branch = bRes.rows[0];
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        distanceKm = haversineKm(lat, lng, branch.latitude, branch.longitude);
        isDeliverable = branch.is_deliverable && branch.is_open && distanceKm <= Number(branch.delivery_radius_km);
        dynamicDeliveryFee = calculateDistanceDeliveryFee({
          baseFee: branch.base_delivery_fee,
          perKmFee: branch.per_km_fee,
          distanceKm,
        });
      } else {
        dynamicDeliveryFee = Number(branch.base_delivery_fee);
        isDeliverable = branch.is_deliverable && branch.is_open;
      }
    }
  }

  const restaurant =
    items.length > 0
      ? {
          id: items[0].restaurant_id,
          name: items[0].restaurant_name,
          slug: items[0].restaurant_slug,
          image_url: items[0].restaurant_image,
          city: items[0].restaurant_city,
          delivery_fee: dynamicDeliveryFee,
          min_order_amount: branch ? Number(branch.min_order_amount) : items[0].min_order_amount,
          delivery_time_min: items[0].delivery_time_min,
          delivery_time_max: items[0].delivery_time_max,
          is_open: items[0].restaurant_is_open,
          branch_id: branch ? branch.id : null,
          branch_name: branch ? branch.branch_name : null,
          delivery_radius_km: branch ? Number(branch.delivery_radius_km) : null,
          distance_km: distanceKm,
          is_deliverable_here: isDeliverable,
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

// GET /api/cart?promo=CODE&lat=&lng=
router.get('/', async (req, res, next) => {
  try {
    const promo = String(req.query.promo || '').trim();
    const lat = req.query.lat !== undefined && req.query.lat !== '' ? Number(req.query.lat) : null;
    const lng = req.query.lng !== undefined && req.query.lng !== '' ? Number(req.query.lng) : null;
    const cart = await buildCartResponse(req.user.id, { promoCode: promo, lat, lng });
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

    // Resolve branch_id belonging to restaurant
    let branchId = data.branch_id || null;
    if (branchId) {
      const bCheck = await query(`SELECT id FROM restaurant_branches WHERE id=$1 AND restaurant_id=$2 LIMIT 1`, [branchId, target.restaurant_id]);
      if (bCheck.rows.length === 0) branchId = null;
    }
    if (!branchId) {
      const bDef = await query(`SELECT id FROM restaurant_branches WHERE restaurant_id=$1 ORDER BY is_primary DESC LIMIT 1`, [target.restaurant_id]);
      if (bDef.rows.length > 0) branchId = bDef.rows[0].id;
    }

    // Enforce single-restaurant cart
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
          error: `Your cart has items from ${existingRes.rows[0].restaurant_name}. Replace basket to order from ${target.restaurant_name}?`,
          current_restaurant: existingRes.rows[0].restaurant_name,
          new_restaurant: target.restaurant_name,
        });
      }
      await query(`DELETE FROM cart_items WHERE user_id = $1`, [req.user.id]);
    }

    const { verified, customizationPrice } = await validateCustomizations(
      data.food_item_id,
      data.selected_customizations
    );

    await query(
      `INSERT INTO cart_items (user_id, food_item_id, branch_id, quantity, special_instructions, selected_customizations, customization_price)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (user_id, food_item_id) DO UPDATE SET
         branch_id = COALESCE(EXCLUDED.branch_id, cart_items.branch_id),
         quantity = LEAST(50, cart_items.quantity + EXCLUDED.quantity),
         special_instructions = CASE WHEN EXCLUDED.special_instructions <> '' THEN EXCLUDED.special_instructions ELSE cart_items.special_instructions END,
         selected_customizations = EXCLUDED.selected_customizations,
         customization_price = EXCLUDED.customization_price`,
      [req.user.id, data.food_item_id, branchId, data.quantity, data.special_instructions, JSON.stringify(verified), customizationPrice]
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
