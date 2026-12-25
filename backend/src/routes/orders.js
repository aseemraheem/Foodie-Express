const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { calculateTotals, generateOrderNumber, round2 } = require('../utils/pricing');
const { haversineKm, calculateDistanceDeliveryFee, estimateDeliveryTime } = require('../utils/geo');
const {
  addOrderListener,
  removeOrderListener,
  writeSse,
  emitOrderUpdate,
  emitNewOrder,
} = require('../utils/events');

const router = express.Router();
router.use(requireAuth);

const createOrderSchema = z.object({
  address_id: z.string().uuid('Please select a valid delivery address'),
  customer_phone: z.string().trim().max(40).optional().default(''),
  payment_method: z.enum(['COD', 'ONLINE_SIMULATED']).default('COD'),
  promo_code: z.string().trim().max(30).optional().default(''),
  customer_notes: z.string().trim().max(300).optional().default(''),
});

async function fetchOrderDetail(orderId, user) {
  const isAdmin = user.role === 'admin';
  const orderRes = await query(
    `SELECT o.id, o.order_number, o.user_id, o.restaurant_id, o.branch_id, o.address_id,
            o.delivery_address_snapshot, o.branch_snapshot, o.status,
            o.subtotal::float AS subtotal, o.delivery_fee::float AS delivery_fee,
            o.service_fee::float AS service_fee, o.tax_amount::float AS tax_amount,
            o.discount_amount::float AS discount_amount,
            o.total_amount::float AS total_amount, o.distance_km::float AS distance_km,
            o.promo_code, o.customer_notes, o.customer_phone, o.rejection_reason,
            o.estimated_delivery_at, o.created_at, o.updated_at,
            r.name AS restaurant_name, r.slug AS restaurant_slug, r.image_url AS restaurant_image,
            r.phone AS restaurant_phone, r.address AS restaurant_address,
            r.delivery_time_min, r.delivery_time_max,
            u.full_name AS customer_name, u.email AS customer_email, u.phone AS user_phone,
            p.method AS payment_method, p.status AS payment_status, p.transaction_ref, p.paid_at,
            EXISTS (SELECT 1 FROM reviews rv WHERE rv.order_id = o.id AND rv.user_id = o.user_id) AS has_review
     FROM orders o
     INNER JOIN restaurants r ON r.id = o.restaurant_id
     INNER JOIN users u ON u.id = o.user_id
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE o.id = $1 ${isAdmin ? '' : 'AND o.user_id = $2'}
     LIMIT 1`,
    isAdmin ? [orderId] : [orderId, user.id]
  );
  if (orderRes.rows.length === 0) return null;
  const order = orderRes.rows[0];

  const [itemsRes, historyRes] = await Promise.all([
    query(
      `SELECT id, food_item_id, item_name_snapshot, item_image_snapshot,
              unit_price::float AS unit_price, quantity,
              customization_price::float AS customization_price,
              selected_customizations,
              line_total::float AS line_total,
              special_instructions
       FROM order_items WHERE order_id = $1 ORDER BY created_at ASC`,
      [orderId]
    ),
    query(
      `SELECT h.id, h.status, h.note, h.created_at, u.full_name AS changed_by_name
       FROM order_status_history h
       LEFT JOIN users u ON u.id = h.changed_by
       WHERE h.order_id = $1
       ORDER BY h.created_at ASC`,
      [orderId]
    ),
  ]);

  return {
    ...order,
    items: itemsRes.rows,
    status_history: historyRes.rows,
  };
}

// POST /api/orders — atomic order placement with branch coverage validation
router.post('/', async (req, res, next) => {
  try {
    const data = createOrderSchema.parse(req.body);

    const createdOrderId = await withTransaction(async (client) => {
      const addrRes = await client.query(
        `SELECT id, label, street_address, apartment, neighborhood, city, postal_code,
                delivery_instructions, latitude, longitude
         FROM addresses WHERE id = $1 AND user_id = $2 LIMIT 1`,
        [data.address_id, req.user.id]
      );
      if (addrRes.rows.length === 0) {
        const err = new Error('Selected delivery address was not found.');
        err.statusCode = 400;
        throw err;
      }
      const address = addrRes.rows[0];

      const cartRes = await client.query(
        `SELECT ci.food_item_id, ci.branch_id, ci.quantity, ci.special_instructions,
                ci.selected_customizations, ci.customization_price::float AS customization_price,
                fi.name, fi.image_url, fi.price::float AS price, fi.is_available,
                fi.restaurant_id, r.name AS restaurant_name, r.delivery_fee::float AS delivery_fee,
                r.min_order_amount::float AS min_order_amount, r.delivery_time_min, r.delivery_time_max,
                r.is_open
         FROM cart_items ci
         INNER JOIN food_items fi ON fi.id = ci.food_item_id
         INNER JOIN restaurants r ON r.id = fi.restaurant_id
         WHERE ci.user_id = $1
         FOR UPDATE OF ci`,
        [req.user.id]
      );

      if (cartRes.rows.length === 0) {
        const err = new Error('Your cart is empty. Add items before checking out.');
        err.statusCode = 400;
        throw err;
      }

      const items = cartRes.rows;
      const first = items[0];
      if (!first.is_open) {
        const err = new Error(`${first.restaurant_name} is currently closed.`);
        err.statusCode = 400;
        throw err;
      }
      if (items.some((i) => !i.is_available)) {
        const err = new Error('One or more items in your cart are no longer available.');
        err.statusCode = 400;
        throw err;
      }
      if (items.some((i) => i.restaurant_id !== first.restaurant_id)) {
        const err = new Error('All items in an order must belong to the same restaurant.');
        err.statusCode = 400;
        throw err;
      }

      // Resolve branch & validate delivery coverage radius
      const branchRes = first.branch_id
        ? await client.query(`SELECT * FROM restaurant_branches WHERE id=$1 LIMIT 1`, [first.branch_id])
        : await client.query(`SELECT * FROM restaurant_branches WHERE restaurant_id=$1 ORDER BY is_primary DESC LIMIT 1`, [first.restaurant_id]);

      const branch = branchRes.rows[0] || null;
      let distanceKm = null;
      let baseDeliveryFee = first.delivery_fee;
      let minOrderAmount = first.min_order_amount;

      if (branch) {
        if (!branch.is_open) {
          const err = new Error(`${first.restaurant_name} (${branch.branch_name}) is currently closed.`);
          err.statusCode = 400;
          throw err;
        }
        if (!branch.is_deliverable) {
          const err = new Error(`${first.restaurant_name} (${branch.branch_name}) does not currently accept deliveries.`);
          err.statusCode = 400;
          throw err;
        }
        minOrderAmount = Number(branch.min_order_amount);
        if (address.latitude != null && address.longitude != null) {
          distanceKm = haversineKm(address.latitude, address.longitude, branch.latitude, branch.longitude);
          if (distanceKm > Number(branch.delivery_radius_km)) {
            const err = new Error(
              `Your selected address is ${distanceKm.toFixed(1)} km away, outside ${first.restaurant_name} (${branch.branch_name})'s ${branch.delivery_radius_km} km delivery radius.`
            );
            err.statusCode = 400;
            throw err;
          }
        }
        // Optional zone surcharge lookup
        const zoneRes = await client.query(
          `SELECT surcharge::float AS surcharge FROM delivery_zones WHERE LOWER(city)=LOWER($1) AND LOWER(neighborhood)=LOWER($2) AND is_active=TRUE LIMIT 1`,
          [branch.city, branch.neighborhood]
        );
        const zoneSurcharge = zoneRes.rows[0]?.surcharge || 0;
        baseDeliveryFee = calculateDistanceDeliveryFee({
          baseFee: branch.base_delivery_fee,
          perKmFee: branch.per_km_fee,
          distanceKm,
          zoneSurcharge,
        });
      }

      const totals = calculateTotals({
        items,
        baseDeliveryFee,
        promoCode: data.promo_code,
      });

      if (totals.subtotal < minOrderAmount) {
        const err = new Error(`Minimum order for ${first.restaurant_name} is Rs. ${minOrderAmount}.`);
        err.statusCode = 400;
        throw err;
      }

      const orderNumber = generateOrderNumber();
      const eta = estimateDeliveryTime(first.delivery_time_min, first.delivery_time_max, distanceKm);
      const estimatedDeliveryAt = new Date(Date.now() + eta.max * 60000);
      const branchSnapshot = branch
        ? {
            id: branch.id,
            branch_name: branch.branch_name,
            street_address: branch.street_address,
            neighborhood: branch.neighborhood,
            city: branch.city,
            phone: branch.phone,
            opening_hours: branch.opening_hours,
          }
        : null;

      const orderRes = await client.query(
        `INSERT INTO orders (
           order_number, user_id, restaurant_id, branch_id, address_id,
           delivery_address_snapshot, branch_snapshot, customer_phone, distance_km,
           status, subtotal, delivery_fee, service_fee, tax_amount, discount_amount, total_amount,
           promo_code, customer_notes, estimated_delivery_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Pending',$10,$11,$12,$13,$14,$15,$16,$17,$18)
         RETURNING id`,
        [
          orderNumber, req.user.id, first.restaurant_id, branch ? branch.id : null, address.id,
          JSON.stringify(address), branchSnapshot ? JSON.stringify(branchSnapshot) : null,
          data.customer_phone || req.user.phone || '', distanceKm,
          totals.subtotal, totals.delivery_fee, totals.service_fee, totals.tax_amount,
          totals.discount_amount, totals.total_amount,
          totals.promo_applied ? totals.promo_applied.code : '',
          data.customer_notes, estimatedDeliveryAt,
        ]
      );
      const orderId = orderRes.rows[0].id;

      for (const item of items) {
        const custPrice = Number(item.customization_price || 0);
        const lineTotal = round2((Number(item.price) + custPrice) * Number(item.quantity));
        await client.query(
          `INSERT INTO order_items (
             order_id, food_item_id, item_name_snapshot, item_image_snapshot,
             unit_price, customization_price, selected_customizations,
             quantity, line_total, special_instructions
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            orderId, item.food_item_id, item.name, item.image_url,
            item.price, custPrice, JSON.stringify(item.selected_customizations || []),
            item.quantity, lineTotal, item.special_instructions,
          ]
        );
      }

      const isOnlineSim = data.payment_method === 'ONLINE_SIMULATED';
      await client.query(
        `INSERT INTO payments (order_id, user_id, method, status, amount, transaction_ref, paid_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          orderId, req.user.id, data.payment_method,
          isOnlineSim ? 'Paid' : 'Pending',
          totals.total_amount,
          isOnlineSim ? `SIM-${orderNumber}` : `COD-${orderNumber}`,
          isOnlineSim ? new Date() : null,
        ]
      );

      await client.query(
        `INSERT INTO order_status_history (order_id, status, note, changed_by)
         VALUES ($1,'Pending',$2,$3)`,
        [orderId, 'Order placed by customer', req.user.id]
      );

      await client.query(`DELETE FROM cart_items WHERE user_id = $1`, [req.user.id]);
      return orderId;
    });

    const order = await fetchOrderDetail(createdOrderId, req.user);
    emitNewOrder(order);
    return res.status(201).json({ order });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT o.id, o.order_number, o.status,
              o.subtotal::float AS subtotal, o.delivery_fee::float AS delivery_fee,
              o.service_fee::float AS service_fee, o.tax_amount::float AS tax_amount,
              o.discount_amount::float AS discount_amount,
              o.total_amount::float AS total_amount, o.distance_km::float AS distance_km,
              o.branch_snapshot, o.estimated_delivery_at, o.created_at,
              r.name AS restaurant_name, r.slug AS restaurant_slug, r.image_url AS restaurant_image,
              p.method AS payment_method, p.status AS payment_status,
              (SELECT COALESCE(SUM(oi.quantity), 0)::int FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o
       INNER JOIN restaurants r ON r.id = o.restaurant_id
       LEFT JOIN payments p ON p.order_id = o.id
       WHERE o.user_id = $1
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    return res.json({ orders: rows });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/:id/stream
router.get('/:id/stream', async (req, res, next) => {
  try {
    const order = await fetchOrderDetail(req.params.id, req.user);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    writeSse(res, 'order_update', order);
    addOrderListener(order.id, res);

    const heartbeat = setInterval(() => res.write(': keepalive\n\n'), 25000);
    req.on('close', () => {
      clearInterval(heartbeat);
      removeOrderListener(order.id, res);
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/:id
router.get('/:id', async (req, res, next) => {
  try {
    const order = await fetchOrderDetail(req.params.id, req.user);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return res.json({ order });
  } catch (err) {
    return next(err);
  }
});

// POST /api/orders/:id/cancel
router.post('/:id/cancel', async (req, res, next) => {
  try {
    const updatedId = await withTransaction(async (client) => {
      const check = await client.query(
        `SELECT id, status FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE`,
        [req.params.id, req.user.id]
      );
      if (check.rows.length === 0) return null;
      if (!['Pending', 'Confirmed'].includes(check.rows[0].status)) {
        const err = new Error('Orders can only be cancelled while Pending or Confirmed.');
        err.statusCode = 400;
        throw err;
      }
      await client.query(`UPDATE orders SET status = 'Cancelled' WHERE id = $1`, [req.params.id]);
      await client.query(
        `UPDATE payments SET status = CASE WHEN status = 'Paid' THEN 'Refunded' ELSE 'Failed' END WHERE order_id = $1`,
        [req.params.id]
      );
      await client.query(
        `INSERT INTO order_status_history (order_id, status, note, changed_by)
         VALUES ($1,'Cancelled','Cancelled by customer',$2)`,
        [req.params.id, req.user.id]
      );
      return req.params.id;
    });
    if (!updatedId) return res.status(404).json({ error: 'Order not found.' });
    const order = await fetchOrderDetail(updatedId, req.user);
    emitOrderUpdate(order);
    return res.json({ order });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
module.exports.fetchOrderDetail = fetchOrderDetail;
