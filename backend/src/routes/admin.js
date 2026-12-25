const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { requireAdmin } = require('../middleware/auth');
const { addAdminListener, removeAdminListener, writeSse, emitOrderUpdate } = require('../utils/events');
const { fetchOrderDetail } = require('./orders');
const { logAdminAction, createNotification } = require('../utils/audit');

const router = express.Router();
router.use(requireAdmin);

const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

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
  city: z.string().trim().min(2).max(80).optional().default('Karachi'),
  description: z.string().trim().max(1000).optional().default(''),
  cuisine_type: z.string().trim().min(2).max(80),
  image_url: z.string().trim().min(1),
  cover_image_url: z.string().trim().optional().default(''),
  rating: z.number().min(0).max(5).optional().default(0),
  delivery_time_min: z.number().int().min(5).max(180).optional().default(25),
  delivery_time_max: z.number().int().min(5).max(180).optional().default(40),
  delivery_fee: z.number().min(0).max(5000).optional().default(120),
  min_order_amount: z.number().min(0).max(10000).optional().default(400),
  address: z.string().trim().min(2).max(255).optional().default('Karachi'),
  phone: z.string().trim().max(40).optional().default(''),
  is_featured: z.boolean().optional().default(false),
  is_open: z.boolean().optional().default(true),
  verification_status: z.enum(['verified', 'partial', 'unverified', 'demo']).optional().default('unverified'),
  source_url: z.string().trim().optional().default(''),
  menu_source_url: z.string().trim().optional().default(''),
});

const branchSchema = z.object({
  restaurant_id: z.string().uuid(),
  branch_name: z.string().trim().min(2).max(140),
  street_address: z.string().trim().min(4).max(255),
  neighborhood: z.string().trim().max(120).optional().default(''),
  city: z.string().trim().min(2).max(80).default('Karachi'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  phone: z.string().trim().max(40).optional().default(''),
  opening_hours: z.string().trim().max(180).optional().default('Hours not verified'),
  delivery_radius_km: z.number().positive().max(50).optional().default(8),
  base_delivery_fee: z.number().min(0).max(5000).optional().default(100),
  per_km_fee: z.number().min(0).max(500).optional().default(20),
  min_order_amount: z.number().min(0).max(10000).optional().default(400),
  is_primary: z.boolean().optional().default(false),
  is_open: z.boolean().optional().default(true),
  is_deliverable: z.boolean().optional().default(true),
  verification_status: z.enum(['verified', 'partial', 'unverified', 'demo']).optional().default('unverified'),
  source_url: z.string().trim().optional().default(''),
});

const zoneSchema = z.object({
  city: z.string().trim().min(2).max(80),
  neighborhood: z.string().trim().min(2).max(120),
  center_lat: z.number().min(-90).max(90),
  center_lng: z.number().min(-180).max(180),
  radius_km: z.number().positive().max(50).default(7),
  base_fee_override: z.number().min(0).nullable().optional(),
  surcharge: z.number().min(0).default(0),
  is_active: z.boolean().optional().default(true),
});

const foodItemSchema = z.object({
  restaurant_id: z.string().uuid(),
  category_id: z.string().uuid().nullable().optional(),
  menu_section: z.string().trim().max(80).optional().default('Main Menu'),
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(800).optional().default(''),
  price: z.number().positive('Price must be greater than 0'),
  original_price: z.number().positive().nullable().optional(),
  image_url: z.string().trim().min(1),
  is_popular: z.boolean().optional().default(false),
  is_vegetarian: z.boolean().optional().default(false),
  is_spicy: z.boolean().optional().default(false),
  is_available: z.boolean().optional().default(true),
  is_verified: z.boolean().optional().default(false),
  price_note: z.string().trim().max(180).optional().default(''),
});

const statusUpdateSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(255).optional().default(''),
});

const userUpdateSchema = z.object({
  role: z.enum(['customer', 'admin']).optional(),
  is_active: z.boolean().optional(),
});

// Simple RFC-4180-safe CSV line parser
function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

// GET /api/admin/stream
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
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Pending') AS pending_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Pending' AND created_at >= NOW() - INTERVAL '24 hours') AS new_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Confirmed') AS confirmed_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Preparing') AS preparing_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Ready for Pickup') AS ready_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Out for Delivery') AS out_for_delivery_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status IN ('Pending','Confirmed','Preparing','Ready for Pickup','Out for Delivery')) AS active_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Delivered') AS delivered_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status = 'Cancelled') AS cancelled_orders,
          (SELECT COALESCE(SUM(total_amount), 0)::float FROM orders WHERE status <> 'Cancelled') AS total_revenue,
          (SELECT COALESCE(SUM(total_amount), 0)::float FROM orders WHERE status <> 'Cancelled' AND created_at >= CURRENT_DATE) AS today_revenue,
          (SELECT COUNT(*)::int FROM restaurants) AS total_restaurants,
          (SELECT COUNT(*)::int FROM restaurants WHERE is_open = TRUE) AS open_restaurants,
          (SELECT COUNT(*)::int FROM restaurants WHERE verification_status = 'verified') AS verified_restaurants,
          (SELECT COUNT(*)::int FROM restaurant_branches) AS total_branches,
          (SELECT COUNT(*)::int FROM food_items) AS total_menu_items,
          (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS total_customers
      `),
      query(`SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status`),
      query(`
        SELECT r.id, r.name, r.city, r.verification_status,
               COUNT(o.id)::int AS orders_count,
               COALESCE(SUM(o.total_amount), 0)::float AS revenue
        FROM restaurants r
        LEFT JOIN orders o ON o.restaurant_id = r.id AND o.status <> 'Cancelled'
        GROUP BY r.id
        ORDER BY revenue DESC, orders_count DESC
        LIMIT 8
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
             (SELECT COUNT(*)::int FROM food_items fi WHERE fi.restaurant_id = r.id) AS menu_count,
             (SELECT COUNT(*)::int FROM restaurant_branches rb WHERE rb.restaurant_id = r.id) AS branches_count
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
         name, slug, category_id, city, description, cuisine_type, image_url, cover_image_url,
         rating, delivery_time_min, delivery_time_max, delivery_fee, min_order_amount,
         address, phone, is_featured, is_open, verification_status, source_url, menu_source_url, verified_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       RETURNING *, rating::float AS rating, delivery_fee::float AS delivery_fee, min_order_amount::float AS min_order_amount`,
      [d.name, slug, d.category_id || null, d.city, d.description, d.cuisine_type, d.image_url, d.cover_image_url || d.image_url,
       d.rating, d.delivery_time_min, d.delivery_time_max, d.delivery_fee, d.min_order_amount,
       d.address, d.phone, d.is_featured, d.is_open, d.verification_status, d.source_url, d.menu_source_url,
       d.verification_status === 'verified' ? new Date() : null]
    );
    return res.status(201).json({ restaurant: rows[0] });
  } catch (err) { return next(err); }
});

router.put('/restaurants/:id', async (req, res, next) => {
  try {
    const d = restaurantSchema.parse(req.body);
    const { rows } = await query(
      `UPDATE restaurants SET
         name=$1, category_id=$2, city=$3, description=$4, cuisine_type=$5, image_url=$6, cover_image_url=$7,
         rating=$8, delivery_time_min=$9, delivery_time_max=$10, delivery_fee=$11, min_order_amount=$12,
         address=$13, phone=$14, is_featured=$15, is_open=$16, verification_status=$17, source_url=$18, menu_source_url=$19
       WHERE id=$20
       RETURNING *, rating::float AS rating, delivery_fee::float AS delivery_fee, min_order_amount::float AS min_order_amount`,
      [d.name, d.category_id || null, d.city, d.description, d.cuisine_type, d.image_url, d.cover_image_url || d.image_url,
       d.rating, d.delivery_time_min, d.delivery_time_max, d.delivery_fee, d.min_order_amount,
       d.address, d.phone, d.is_featured, d.is_open, d.verification_status, d.source_url, d.menu_source_url, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Restaurant not found.' });
    return res.json({ restaurant: rows[0] });
  } catch (err) { return next(err); }
});

router.patch('/restaurants/:id/verify', async (req, res, next) => {
  try {
    const status = String(req.body.verification_status || 'verified');
    if (!['verified', 'partial', 'unverified', 'demo'].includes(status)) {
      return res.status(400).json({ error: 'Invalid verification status.' });
    }
    const { rows } = await query(
      `UPDATE restaurants
       SET verification_status=$1, source_url=COALESCE($2, source_url), verified_at=NOW()
       WHERE id=$3 RETURNING id, name, verification_status, source_url, verified_at`,
      [status, req.body.source_url ?? null, req.params.id]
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

// ---- BRANCHES ----
router.get('/branches', async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT b.*, b.delivery_radius_km::float AS delivery_radius_km,
             b.base_delivery_fee::float AS base_delivery_fee,
             b.per_km_fee::float AS per_km_fee,
             b.min_order_amount::float AS min_order_amount,
             r.name AS restaurant_name
      FROM restaurant_branches b
      INNER JOIN restaurants r ON r.id = b.restaurant_id
      ORDER BY b.city ASC, r.name ASC, b.is_primary DESC
    `);
    return res.json({ branches: rows });
  } catch (err) { return next(err); }
});

router.post('/branches', async (req, res, next) => {
  try {
    const d = branchSchema.parse(req.body);
    const { rows } = await query(
      `INSERT INTO restaurant_branches (
         restaurant_id, branch_name, street_address, neighborhood, city, latitude, longitude,
         phone, opening_hours, delivery_radius_km, base_delivery_fee, per_km_fee, min_order_amount,
         is_primary, is_open, is_deliverable, verification_status, source_url, verified_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
       RETURNING *`,
      [d.restaurant_id, d.branch_name, d.street_address, d.neighborhood, d.city, d.latitude, d.longitude,
       d.phone, d.opening_hours, d.delivery_radius_km, d.base_delivery_fee, d.per_km_fee, d.min_order_amount,
       d.is_primary, d.is_open, d.is_deliverable, d.verification_status, d.source_url,
       d.verification_status === 'verified' ? new Date() : null]
    );
    return res.status(201).json({ branch: rows[0] });
  } catch (err) { return next(err); }
});

router.put('/branches/:id', async (req, res, next) => {
  try {
    const d = branchSchema.parse(req.body);
    const { rows } = await query(
      `UPDATE restaurant_branches SET
         restaurant_id=$1, branch_name=$2, street_address=$3, neighborhood=$4, city=$5,
         latitude=$6, longitude=$7, phone=$8, opening_hours=$9, delivery_radius_km=$10,
         base_delivery_fee=$11, per_km_fee=$12, min_order_amount=$13, is_primary=$14,
         is_open=$15, is_deliverable=$16, verification_status=$17, source_url=$18,
         verified_at=CASE WHEN $17='verified' THEN NOW() ELSE verified_at END
       WHERE id=$19 RETURNING *`,
      [d.restaurant_id, d.branch_name, d.street_address, d.neighborhood, d.city, d.latitude, d.longitude,
       d.phone, d.opening_hours, d.delivery_radius_km, d.base_delivery_fee, d.per_km_fee, d.min_order_amount,
       d.is_primary, d.is_open, d.is_deliverable, d.verification_status, d.source_url, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Branch not found.' });
    return res.json({ branch: rows[0] });
  } catch (err) { return next(err); }
});

router.delete('/branches/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query(`DELETE FROM restaurant_branches WHERE id=$1`, [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Branch not found.' });
    return res.json({ deleted: true });
  } catch (err) { return next(err); }
});

// ---- DELIVERY ZONES ----
router.get('/delivery-zones', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT *, radius_km::float AS radius_km, base_fee_override::float AS base_fee_override, surcharge::float AS surcharge
       FROM delivery_zones ORDER BY city ASC, neighborhood ASC`
    );
    return res.json({ zones: rows });
  } catch (err) { return next(err); }
});

router.post('/delivery-zones', async (req, res, next) => {
  try {
    const d = zoneSchema.parse(req.body);
    const { rows } = await query(
      `INSERT INTO delivery_zones (city, neighborhood, center_lat, center_lng, radius_km, base_fee_override, surcharge, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (city, neighborhood) DO UPDATE SET
         center_lat=EXCLUDED.center_lat, center_lng=EXCLUDED.center_lng,
         radius_km=EXCLUDED.radius_km, base_fee_override=EXCLUDED.base_fee_override,
         surcharge=EXCLUDED.surcharge, is_active=EXCLUDED.is_active
       RETURNING *`,
      [d.city, d.neighborhood, d.center_lat, d.center_lng, d.radius_km, d.base_fee_override ?? null, d.surcharge, d.is_active]
    );
    return res.status(201).json({ zone: rows[0] });
  } catch (err) { return next(err); }
});

router.delete('/delivery-zones/:id', async (req, res, next) => {
  try {
    await query(`DELETE FROM delivery_zones WHERE id=$1`, [req.params.id]);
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
       ORDER BY r.name ASC, fi.menu_section ASC, fi.name ASC`,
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
         restaurant_id, category_id, menu_section, name, description, price, original_price,
         image_url, is_popular, is_vegetarian, is_spicy, is_available, is_verified, price_note
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *, price::float AS price, original_price::float AS original_price`,
      [d.restaurant_id, d.category_id || null, d.menu_section, d.name, d.description, d.price, d.original_price || null,
       d.image_url, d.is_popular, d.is_vegetarian, d.is_spicy, d.is_available, d.is_verified, d.price_note]
    );
    return res.status(201).json({ item: rows[0] });
  } catch (err) { return next(err); }
});

router.put('/food-items/:id', async (req, res, next) => {
  try {
    const d = foodItemSchema.parse(req.body);
    const { rows } = await query(
      `UPDATE food_items SET
         restaurant_id=$1, category_id=$2, menu_section=$3, name=$4, description=$5, price=$6, original_price=$7,
         image_url=$8, is_popular=$9, is_vegetarian=$10, is_spicy=$11, is_available=$12, is_verified=$13, price_note=$14
       WHERE id=$15
       RETURNING *, price::float AS price, original_price::float AS original_price`,
      [d.restaurant_id, d.category_id || null, d.menu_section, d.name, d.description, d.price, d.original_price || null,
       d.image_url, d.is_popular, d.is_vegetarian, d.is_spicy, d.is_available, d.is_verified, d.price_note, req.params.id]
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

// ---- CSV BULK IMPORT ----
// Accepts JSON { csv: "name,city,cuisine_type,branch_name,street_address,neighborhood,latitude,longitude,phone,opening_hours,delivery_radius_km,base_delivery_fee" }
router.post('/import/csv', async (req, res, next) => {
  try {
    const csv = String(req.body.csv || '').trim();
    if (!csv) return res.status(400).json({ error: 'CSV content is required.' });
    const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return res.status(400).json({ error: 'Provide a header row and at least one data row.' });

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idx = (k) => headers.indexOf(k);
    if (idx('name') === -1 || idx('latitude') === -1 || idx('longitude') === -1) {
      return res.status(400).json({ error: 'CSV must include at least name, latitude, and longitude columns.' });
    }

    let imported = 0;
    const errors = [];
    for (let i = 1; i < lines.length; i++) {
      try {
        const cols = parseCsvLine(lines[i]);
        const name = cols[idx('name')] || '';
        const lat = Number(cols[idx('latitude')]);
        const lng = Number(cols[idx('longitude')]);
        if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) {
          errors.push(`Row ${i + 1}: Invalid name or coordinates`);
          continue;
        }
        const city = cols[idx('city')] || 'Karachi';
        const cuisine = cols[idx('cuisine_type')] || 'Pakistani';
        const branchName = cols[idx('branch_name')] || 'Main Branch';
        const street = cols[idx('street_address')] || city;
        const neighborhood = cols[idx('neighborhood')] || '';
        const phone = cols[idx('phone')] || '';
        const hours = cols[idx('opening_hours')] || 'Hours not verified';
        const radius = Number(cols[idx('delivery_radius_km')] || 8);
        const fee = Number(cols[idx('base_delivery_fee')] || 100);
        const slug = `${slugify(name)}-${slugify(city)}`;

        const rRes = await query(
          `INSERT INTO restaurants (name, slug, city, cuisine_type, image_url, address, phone, verification_status)
           VALUES ($1,$2,$3,$4,'/images/rest-bbq.jpg',$5,$6,'unverified')
           ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name
           RETURNING id`,
          [name, slug, city, cuisine, street, phone]
        );
        await query(
          `INSERT INTO restaurant_branches (
             restaurant_id, branch_name, street_address, neighborhood, city,
             latitude, longitude, phone, opening_hours, delivery_radius_km, base_delivery_fee,
             is_primary, verification_status
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,TRUE,'unverified')
           ON CONFLICT (restaurant_id, branch_name) DO UPDATE SET
             latitude=EXCLUDED.latitude, longitude=EXCLUDED.longitude, street_address=EXCLUDED.street_address`,
          [rRes.rows[0].id, branchName, street, neighborhood, city, lat, lng, phone, hours, radius, fee]
        );
        imported++;
      } catch (rowErr) {
        errors.push(`Row ${i + 1}: ${rowErr.message}`);
      }
    }

    return res.json({ imported, errors, total_rows: lines.length - 1 });
  } catch (err) {
    return next(err);
  }
});

// ---- ORDERS ----
const rejectOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a rejection reason (min 3 characters)').max(300),
});

router.get('/orders', async (req, res, next) => {
  try {
    const status = String(req.query.status || '').trim();
    const search = String(req.query.search || '').trim();
    const conditions = [];
    const params = [];

    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`o.status = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(o.order_number ILIKE $${idx} OR u.full_name ILIKE $${idx} OR u.email ILIKE $${idx} OR r.name ILIKE $${idx})`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT o.id, o.order_number, o.user_id, o.status,
              o.subtotal::float AS subtotal, o.delivery_fee::float AS delivery_fee,
              o.service_fee::float AS service_fee, o.tax_amount::float AS tax_amount,
              o.discount_amount::float AS discount_amount,
              o.total_amount::float AS total_amount, o.distance_km::float AS distance_km,
              o.delivery_address_snapshot, o.branch_snapshot, o.customer_phone,
              o.customer_notes, o.rejection_reason, o.created_at, o.updated_at,
              r.name AS restaurant_name, u.full_name AS customer_name, u.email AS customer_email,
              u.phone AS user_phone,
              p.method AS payment_method, p.status AS payment_status,
              (SELECT COALESCE(SUM(oi.quantity), 0)::int FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o
       INNER JOIN restaurants r ON r.id = o.restaurant_id
       INNER JOIN users u ON u.id = o.user_id
       LEFT JOIN payments p ON p.order_id = o.id
       ${where}
       ORDER BY o.created_at DESC
       LIMIT 200`,
      params
    );

    // Attach line items & customizations + status history in two batch queries
    const orderIds = rows.map((o) => o.id);
    const itemsMap = new Map();
    const historyMap = new Map();
    if (orderIds.length > 0) {
      const [itemsRes, histRes] = await Promise.all([
        query(
          `SELECT order_id, id, item_name_snapshot, item_image_snapshot,
                  unit_price::float AS unit_price, customization_price::float AS customization_price,
                  selected_customizations, quantity, line_total::float AS line_total,
                  special_instructions
           FROM order_items WHERE order_id = ANY($1::uuid[]) ORDER BY created_at ASC`,
          [orderIds]
        ),
        query(
          `SELECT h.order_id, h.id, h.status, h.note, h.created_at, u.full_name AS changed_by_name
           FROM order_status_history h
           LEFT JOIN users u ON u.id = h.changed_by
           WHERE h.order_id = ANY($1::uuid[])
           ORDER BY h.created_at ASC`,
          [orderIds]
        ),
      ]);
      for (const it of itemsRes.rows) {
        if (!itemsMap.has(it.order_id)) itemsMap.set(it.order_id, []);
        itemsMap.get(it.order_id).push(it);
      }
      for (const h of histRes.rows) {
        if (!historyMap.has(h.order_id)) historyMap.set(h.order_id, []);
        historyMap.get(h.order_id).push(h);
      }
    }

    const enriched = rows.map((o) => ({
      ...o,
      customer_phone: o.customer_phone || o.user_phone || '',
      items: itemsMap.get(o.id) || [],
      status_history: historyMap.get(o.id) || [],
    }));
    return res.json({ orders: enriched });
  } catch (err) { return next(err); }
});

// Shared helper for audited order transitions + customer notification
async function transitionOrderStatus({ orderId, newStatus, note, rejectionReason = null, admin }) {
  const result = await withTransaction(async (client) => {
    const check = await client.query(
      `SELECT id, user_id, order_number, status FROM orders WHERE id = $1 FOR UPDATE`,
      [orderId]
    );
    if (check.rows.length === 0) return null;
    const prev = check.rows[0];

    await client.query(
      `UPDATE orders
       SET status = $1,
           rejection_reason = COALESCE($2, rejection_reason),
           last_action_at = NOW()
       WHERE id = $3`,
      [newStatus, rejectionReason, orderId]
    );

    const historyNote = note || (rejectionReason ? `Rejected: ${rejectionReason}` : `Updated to ${newStatus}`);
    await client.query(
      `INSERT INTO order_status_history (order_id, status, note, changed_by)
       VALUES ($1, $2, $3, $4)`,
      [orderId, newStatus, historyNote, admin.id]
    );

    if (newStatus === 'Delivered') {
      await client.query(
        `UPDATE payments SET status = 'Paid', paid_at = COALESCE(paid_at, NOW()) WHERE order_id = $1`,
        [orderId]
      );
    } else if (newStatus === 'Cancelled') {
      await client.query(
        `UPDATE payments SET status = CASE WHEN status = 'Paid' THEN 'Refunded' ELSE 'Failed' END WHERE order_id = $1`,
        [orderId]
      );
    }

    await createNotification(client, {
      userId: prev.user_id,
      orderId,
      title: `Order ${prev.order_number} is ${newStatus}`,
      message: historyNote,
      type: newStatus === 'Cancelled' ? 'order_cancelled' : 'order_status',
    });

    await logAdminAction(client, {
      admin,
      action: rejectionReason ? 'ORDER_REJECTED' : `ORDER_STATUS_${newStatus.toUpperCase().replace(/\s+/g, '_')}`,
      entityType: 'order',
      entityId: orderId,
      details: { order_number: prev.order_number, from: prev.status, to: newStatus, note: historyNote, rejection_reason: rejectionReason },
    });

    return orderId;
  });
  return result;
}

// POST /api/admin/orders/:id/approve — explicitly approve Pending -> Confirmed
router.post('/orders/:id/approve', async (req, res, next) => {
  try {
    const checkRes = await query(`SELECT status FROM orders WHERE id = $1 LIMIT 1`, [req.params.id]);
    if (checkRes.rows.length === 0) return res.status(404).json({ error: 'Order not found.' });
    if (checkRes.rows[0].status !== 'Pending') {
      return res.status(400).json({ error: `Only Pending orders can be approved (currently ${checkRes.rows[0].status}).` });
    }
    const updatedId = await transitionOrderStatus({
      orderId: req.params.id,
      newStatus: 'Confirmed',
      note: String(req.body?.note || '').trim() || 'Order approved and confirmed by owner.',
      admin: req.user,
    });
    const order = await fetchOrderDetail(updatedId, req.user);
    emitOrderUpdate(order);
    return res.json({ order });
  } catch (err) { return next(err); }
});

// POST /api/admin/orders/:id/reject — reject Pending/Confirmed order with required reason
router.post('/orders/:id/reject', async (req, res, next) => {
  try {
    const data = rejectOrderSchema.parse(req.body);
    const checkRes = await query(`SELECT status FROM orders WHERE id = $1 LIMIT 1`, [req.params.id]);
    if (checkRes.rows.length === 0) return res.status(404).json({ error: 'Order not found.' });
    if (!['Pending', 'Confirmed', 'Preparing'].includes(checkRes.rows[0].status)) {
      return res.status(400).json({ error: `Cannot reject an order in "${checkRes.rows[0].status}" status.` });
    }
    const updatedId = await transitionOrderStatus({
      orderId: req.params.id,
      newStatus: 'Cancelled',
      note: `Rejected by restaurant/admin: ${data.reason}`,
      rejectionReason: data.reason,
      admin: req.user,
    });
    const order = await fetchOrderDetail(updatedId, req.user);
    emitOrderUpdate(order);
    return res.json({ order });
  } catch (err) { return next(err); }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const data = statusUpdateSchema.parse(req.body);
    const updatedId = await transitionOrderStatus({
      orderId: req.params.id,
      newStatus: data.status,
      note: data.note,
      admin: req.user,
    });
    if (!updatedId) return res.status(404).json({ error: 'Order not found.' });
    const order = await fetchOrderDetail(updatedId, req.user);
    emitOrderUpdate(order);
    return res.json({ order });
  } catch (err) { return next(err); }
});

// ---- AUDIT LOGS ----
router.get('/audit-logs', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, admin_id, admin_email, action, entity_type, entity_id, details, created_at
       FROM admin_audit_logs
       ORDER BY created_at DESC
       LIMIT 100`
    );
    return res.json({ logs: rows });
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
