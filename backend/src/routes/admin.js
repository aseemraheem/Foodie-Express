const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { requireAdmin } = require('../middleware/auth');
const { addAdminListener, removeAdminListener, writeSse, emitOrderUpdate } = require('../utils/events');
const { fetchOrderDetail } = require('./orders');

const router = express.Router();
router.use(requireAdmin);

const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().max(80).optional(),
  icon: z.string().trim().max(40).optional().default('utensils'),
  image_url: z.string().trim().optional().default(''),
  sort_order: z.number().int().min(0).optional().default(0),
  is_active: z.boolean().optional().default(true),
});

const restaurantSchema = z.object({
  name: z.string().trim().min(2).max(140),
  category_id: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(1000).optional().default(''),
  cuisine_type: z.string().trim().min(2).max(80),
  image_url: z.string().trim().min(1),
  cover_image_url: z.string().trim().optional().default(''),
  rating: z.number().min(0).max(5).optional().default(4.5),
  delivery_time_min: z.number().int().min(5).max(180).optional().default(25),
  delivery_time_max: z.number().int().min(5).max(180).optional().default(40),
  delivery_fee: z.number().min(0).max(5000).optional().default(150),
  min_order_amount: z.number().min(0).max(10000).optional().default(300),
  address: z.string().trim().min(2).max(255).optional().default('Main Boulevard'),
  phone: z.string().trim().max(30).optional().default(''),
  is_featured: z.boolean().optional().default(false),
  is_open: z.boolean().optional().default(true),
});

const foodItemSchema = z.object({
  restaurant_id: z.string().uuid(),
  category_id: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(800).optional().default(''),
  price: z.number().positive('Price must be greater than 0'),
  original_price: z.number().positive().nullable().optional(),
  image_url: z.string().trim().min(1),
  is_popular: z.boolean().optional().default(false),
  is_vegetarian: z.boolean().optional().default(false),
  is_spicy: z.boolean().optional().default(false),
  is_available: z.boolean().optional().default(true),
});

const statusUpdateSchema = z.object({
  status: z.enum(['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled']),
  note: z.string().trim().max(255).optional().default(''),
});

const userUpdateSchema = z.object({
  role: z.enum(['customer', 'admin']).optional(),
  is_active: z.boolean().optional(),
});

// GET /api/admin/stream — real-time order events for Admin Console
router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  writeSse(res, 'connected', { ok: true });
  addAdminListener(res);
  const heartbeat = setInterval(() => res.write(': keepalive\n\n'), 25000);
  req.on('close', () => {
    clearInterval(heartbeat);
    removeAdminListener(res);
  });
});

// GET /api/admin/stats
router.get('/stats', async (_req, res, next) => {
  try {
    const [totals, statusRows, topRests, dailySales] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM orders) AS total_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status IN ('Pending','Confirmed','Preparing','Out for Delivery')) AS active_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Delivered') AS delivered_orders,
          (SELECT COALESCE(SUM(total_amount), 0)::float FROM orders WHERE status <> 'Cancelled') AS total_revenue,
          (SELECT COALESCE(SUM(total_amount), 0)::float FROM orders WHERE status <> 'Cancelled' AND created_at >= CURRENT_DATE) AS today_revenue,
          (SELECT COUNT(*)::int FROM restaurants) AS total_restaurants,
          (SELECT COUNT(*)::int FROM food_items) AS total_menu_items,
          (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS total_customers
      `),
      query(`SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status`),
      query(`
        SELECT r.id, r.name, COUNT(o.id)::int AS orders_count,
               COALESCE(SUM(o.total_amount), 0)::float AS revenue
        FROM restaurants r
        LEFT JOIN orders o ON o.restaurant_id = r.id AND o.status <> 'Cancelled'
        GROUP BY r.id
        ORDER BY revenue DESC, orders_count DESC
        LIMIT 5
      `),
      query(`
        SELECT TO_CHAR(day::date, 'Mon DD') AS label,
               COALESCE(SUM(o.total_amount), 0)::float AS revenue,
               COUNT(o.id)::int AS orders
        FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') AS day
        LEFT JOIN orders o ON o.created_at::date = day::date AND o.status <> 'Cancelled'
        GROUP BY day
        ORDER BY day ASC
      `),
    ]);

    return res.json({
      stats: totals.rows[0],
      orders_by_status: statusRows.rows,
      top_restaurants: topRests.rows,
      daily_sales: dailySales.rows,
    });
  } catch (err) {
    return next(err);
  }
});

// ---- CATEGORIES ----
router.get('/categories', async (_req, res, next) => {
  try {
    const { rows } = await query(`SELECT * FROM categories ORDER BY sort_order ASC, name ASC`);
    return res.json({ categories: rows });
  } catch (err) { return next(err); }
});

router.post('/categories', async (req, res, next) => {
  try {
    const data = categorySchema.parse(req.body);
    const slug = slugify(data.slug || data.name);
    const { rows } = await query(
      `INSERT INTO categories (name, slug, icon, image_url, sort_order, is_active)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [data.name, slug, data.icon, data.image_url, data.sort_order, data.is_active]
    );
    return res.status(201).json({ category: rows[0] });
  } catch (err) { return next(err); }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const data = categorySchema.parse(req.body);
    const slug = slugify(data.slug || data.name);
    const { rows } = await query(
      `UPDATE categories SET name=$1, slug=$2, icon=$3, image_url=$4, sort_order=$5, is_active=$6
       WHERE id=$7 RETURNING *`,
      [data.name, slug, data.icon, data.image_url, data.sort_order, data.is_active, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Category not found.' });
    return res.json({ category: rows[0] });
  } catch (err) { return next(err); }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query(`DELETE FROM categories WHERE id = $1`, [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Category not found.' });
    return res.json({ deleted: true });
  } catch (err) { return next(err); }
});

// ---- RESTAURANTS ----
router.get('/restaurants', async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT r.*, r.rating::float AS rating, r.delivery_fee::float AS delivery_fee,
             r.min_order_amount::float AS min_order_amount, c.name AS category_name,
             (SELECT COUNT(*)::int FROM food_items fi WHERE fi.restaurant_id = r.id) AS menu_count
      FROM restaurants r
      LEFT JOIN categories c ON c.id = r.category_id
      ORDER BY r.created_at DESC
    `);
    return res.json({ restaurants: rows });
  } catch (err) { return next(err); }
});

router.post('/restaurants', async (req, res, next) => {
  try {
    const d = restaurantSchema.parse(req.body);
    if (d.delivery_time_max < d.delivery_time_min) {
      return res.status(400).json({ error: 'Max delivery time must be >= min delivery time.' });
    }
    const slug = `${slugify(d.name)}-${Math.random().toString(36).slice(2, 6)}`;
    const { rows } = await query(
      `INSERT INTO restaurants (
         name, slug, category_id, description, cuisine_type, image_url, cover_image_url,
         rating, delivery_time_min, delivery_time_max, delivery_fee, min_order_amount,
         address, phone, is_featured, is_open
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING *, rating::float AS rating, delivery_fee::float AS delivery_fee, min_order_amount::float AS min_order_amount`,
      [d.name, slug, d.category_id || null, d.description, d.cuisine_type, d.image_url, d.cover_image_url || d.image_url,
       d.rating, d.delivery_time_min, d.delivery_time_max, d.delivery_fee, d.min_order_amount,
       d.address, d.phone, d.is_featured, d.is_open]
    );
    return res.status(201).json({ restaurant: rows[0] });
  } catch (err) { return next(err); }
});

router.put('/restaurants/:id', async (req, res, next) => {
  try {
    const d = restaurantSchema.parse(req.body);
    const { rows } = await query(
      `UPDATE restaurants SET
         name=$1, category_id=$2, description=$3, cuisine_type=$4, image_url=$5, cover_image_url=$6,
         rating=$7, delivery_time_min=$8, delivery_time_max=$9, delivery_fee=$10, min_order_amount=$11,
         address=$12, phone=$13, is_featured=$14, is_open=$15
       WHERE id=$16
       RETURNING *, rating::float AS rating, delivery_fee::float AS delivery_fee, min_order_amount::float AS min_order_amount`,
      [d.name, d.category_id || null, d.description, d.cuisine_type, d.image_url, d.cover_image_url || d.image_url,
       d.rating, d.delivery_time_min, d.delivery_time_max, d.delivery_fee, d.min_order_amount,
       d.address, d.phone, d.is_featured, d.is_open, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Restaurant not found.' });
    return res.json({ restaurant: rows[0] });
  } catch (err) { return next(err); }
});

router.delete('/restaurants/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query(`DELETE FROM restaurants WHERE id = $1`, [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Restaurant not found.' });
    return res.json({ deleted: true });
  } catch (err) { return next(err); }
});

// ---- FOOD ITEMS ----
router.get('/food-items', async (req, res, next) => {
  try {
    const restId = String(req.query.restaurant_id || '').trim();
    const { rows } = await query(
      `SELECT fi.*, fi.price::float AS price, fi.original_price::float AS original_price,
              r.name AS restaurant_name, c.name AS category_name
       FROM food_items fi
       INNER JOIN restaurants r ON r.id = fi.restaurant_id
       LEFT JOIN categories c ON c.id = fi.category_id
       ${restId ? 'WHERE fi.restaurant_id = $1' : ''}
       ORDER BY r.name ASC, fi.name ASC`,
      restId ? [restId] : []
    );
    return res.json({ items: rows });
  } catch (err) { return next(err); }
});

router.post('/food-items', async (req, res, next) => {
  try {
    const d = foodItemSchema.parse(req.body);
    const { rows } = await query(
      `INSERT INTO food_items (
         restaurant_id, category_id, name, description, price, original_price,
         image_url, is_popular, is_vegetarian, is_spicy, is_available
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *, price::float AS price, original_price::float AS original_price`,
      [d.restaurant_id, d.category_id || null, d.name, d.description, d.price, d.original_price || null,
       d.image_url, d.is_popular, d.is_vegetarian, d.is_spicy, d.is_available]
    );
    return res.status(201).json({ item: rows[0] });
  } catch (err) { return next(err); }
});

router.put('/food-items/:id', async (req, res, next) => {
  try {
    const d = foodItemSchema.parse(req.body);
    const { rows } = await query(
      `UPDATE food_items SET
         restaurant_id=$1, category_id=$2, name=$3, description=$4, price=$5, original_price=$6,
         image_url=$7, is_popular=$8, is_vegetarian=$9, is_spicy=$10, is_available=$11
       WHERE id=$12
       RETURNING *, price::float AS price, original_price::float AS original_price`,
      [d.restaurant_id, d.category_id || null, d.name, d.description, d.price, d.original_price || null,
       d.image_url, d.is_popular, d.is_vegetarian, d.is_spicy, d.is_available, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Food item not found.' });
    return res.json({ item: rows[0] });
  } catch (err) { return next(err); }
});

router.delete('/food-items/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query(`DELETE FROM food_items WHERE id = $1`, [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Food item not found.' });
    return res.json({ deleted: true });
  } catch (err) { return next(err); }
});

// ---- ORDERS ----
router.get('/orders', async (req, res, next) => {
  try {
    const status = String(req.query.status || '').trim();
    const { rows } = await query(
      `SELECT o.id, o.order_number, o.status,
              o.subtotal::float AS subtotal, o.delivery_fee::float AS delivery_fee,
              o.service_fee::float AS service_fee, o.discount_amount::float AS discount_amount,
              o.total_amount::float AS total_amount, o.delivery_address_snapshot,
              o.customer_notes, o.created_at,
              r.name AS restaurant_name, u.full_name AS customer_name, u.email AS customer_email,
              p.method AS payment_method, p.status AS payment_status,
              (SELECT COALESCE(SUM(oi.quantity), 0)::int FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o
       INNER JOIN restaurants r ON r.id = o.restaurant_id
       INNER JOIN users u ON u.id = o.user_id
       LEFT JOIN payments p ON p.order_id = o.id
       ${status && status !== 'All' ? 'WHERE o.status = $1' : ''}
       ORDER BY o.created_at DESC
       LIMIT 200`,
      status && status !== 'All' ? [status] : []
    );
    return res.json({ orders: rows });
  } catch (err) { return next(err); }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const data = statusUpdateSchema.parse(req.body);
    const updatedId = await withTransaction(async (client) => {
      const check = await client.query(`SELECT id FROM orders WHERE id = $1 FOR UPDATE`, [req.params.id]);
      if (check.rows.length === 0) return null;

      await client.query(`UPDATE orders SET status = $1 WHERE id = $2`, [data.status, req.params.id]);
      await client.query(
        `INSERT INTO order_status_history (order_id, status, note, changed_by)
         VALUES ($1,$2,$3,$4)`,
        [req.params.id, data.status, data.note || `Updated to ${data.status}`, req.user.id]
      );
      if (data.status === 'Delivered') {
        await client.query(
          `UPDATE payments SET status = 'Paid', paid_at = COALESCE(paid_at, NOW()) WHERE order_id = $1`,
          [req.params.id]
        );
      } else if (data.status === 'Cancelled') {
        await client.query(
          `UPDATE payments SET status = CASE WHEN status = 'Paid' THEN 'Refunded' ELSE 'Failed' END WHERE order_id = $1`,
          [req.params.id]
        );
      }
      return req.params.id;
    });

    if (!updatedId) return res.status(404).json({ error: 'Order not found.' });
    const order = await fetchOrderDetail(updatedId, req.user);
    emitOrderUpdate(order);
    return res.json({ order });
  } catch (err) { return next(err); }
});

// ---- USERS ----
router.get('/users', async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
             (SELECT COUNT(*)::int FROM orders o WHERE o.user_id = u.id) AS orders_count,
             (SELECT COALESCE(SUM(o.total_amount), 0)::float FROM orders o WHERE o.user_id = u.id AND o.status <> 'Cancelled') AS total_spent
      FROM users u
      ORDER BY u.created_at DESC
    `);
    return res.json({ users: rows });
  } catch (err) { return next(err); }
});

router.patch('/users/:id', async (req, res, next) => {
  try {
    const data = userUpdateSchema.parse(req.body);
    if (req.params.id === req.user.id && data.is_active === false) {
      return res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
    }
    const { rows } = await query(
      `UPDATE users
       SET role = COALESCE($1, role),
           is_active = COALESCE($2, is_active)
       WHERE id = $3
       RETURNING id, full_name, email, phone, role, is_active, created_at`,
      [data.role ?? null, data.is_active ?? null, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: rows[0] });
  } catch (err) { return next(err); }
});

module.exports = router;
