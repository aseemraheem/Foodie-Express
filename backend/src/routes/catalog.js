const express = require('express');
const { query } = require('../config/db');
const { PROMO_CODES } = require('../utils/pricing');

const router = express.Router();

// GET /api/categories
router.get('/categories', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.id, c.name, c.slug, c.icon, c.image_url, c.sort_order,
              COUNT(r.id)::int AS restaurant_count
       FROM categories c
       LEFT JOIN restaurants r ON r.category_id = c.id
       WHERE c.is_active = TRUE
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    );
    return res.json({ categories: rows });
  } catch (err) {
    return next(err);
  }
});

// GET /api/promos
router.get('/promos', (_req, res) => {
  const promos = Object.entries(PROMO_CODES).map(([code, meta]) => ({
    code,
    ...meta,
  }));
  return res.json({ promos });
});

// GET /api/restaurants?search=&category=&featured=&sort=&open=
router.get('/restaurants', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim().toLowerCase();
    const featured = req.query.featured === 'true';
    const openOnly = req.query.open === 'true';
    const sort = String(req.query.sort || 'featured');

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(
        r.name ILIKE $${idx}
        OR r.cuisine_type ILIKE $${idx}
        OR r.description ILIKE $${idx}
        OR EXISTS (
          SELECT 1 FROM food_items fi
          WHERE fi.restaurant_id = r.id AND fi.is_available = TRUE
            AND (fi.name ILIKE $${idx} OR fi.description ILIKE $${idx})
        )
      )`);
    }

    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`LOWER(c.slug) = $${params.length}`);
    }

    if (featured) {
      conditions.push(`r.is_featured = TRUE`);
    }

    if (openOnly) {
      conditions.push(`r.is_open = TRUE`);
    }

    let orderBy = 'r.is_featured DESC, r.rating DESC, r.review_count DESC';
    if (sort === 'rating') orderBy = 'r.rating DESC, r.review_count DESC';
    else if (sort === 'delivery_time') orderBy = 'r.delivery_time_min ASC, r.rating DESC';
    else if (sort === 'delivery_fee') orderBy = 'r.delivery_fee ASC, r.rating DESC';
    else if (sort === 'name') orderBy = 'r.name ASC';

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT r.id, r.name, r.slug, r.description, r.cuisine_type, r.image_url, r.cover_image_url,
              r.rating::float AS rating, r.review_count, r.delivery_time_min, r.delivery_time_max,
              r.delivery_fee::float AS delivery_fee, r.min_order_amount::float AS min_order_amount,
              r.address, r.phone, r.is_featured, r.is_open,
              c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
              (SELECT COUNT(*)::int FROM food_items fi WHERE fi.restaurant_id = r.id AND fi.is_available = TRUE) AS menu_count
       FROM restaurants r
       LEFT JOIN categories c ON c.id = r.category_id
       ${whereClause}
       ORDER BY ${orderBy}`,
      params
    );

    return res.json({ restaurants: rows });
  } catch (err) {
    return next(err);
  }
});

// GET /api/restaurants/:idOrSlug
router.get('/restaurants/:idOrSlug', async (req, res, next) => {
  try {
    const key = String(req.params.idOrSlug).trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
    const { rows } = await query(
      `SELECT r.id, r.name, r.slug, r.description, r.cuisine_type, r.image_url, r.cover_image_url,
              r.rating::float AS rating, r.review_count, r.delivery_time_min, r.delivery_time_max,
              r.delivery_fee::float AS delivery_fee, r.min_order_amount::float AS min_order_amount,
              r.address, r.phone, r.is_featured, r.is_open,
              c.id AS category_id, c.name AS category_name, c.slug AS category_slug
       FROM restaurants r
       LEFT JOIN categories c ON c.id = r.category_id
       WHERE ${isUuid ? 'r.id = $1' : 'r.slug = $1'}
       LIMIT 1`,
      [key]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Restaurant not found.' });
    }
    const restaurant = rows[0];
    const itemsRes = await query(
      `SELECT id, restaurant_id, category_id, name, description,
              price::float AS price, original_price::float AS original_price,
              image_url, is_popular, is_vegetarian, is_spicy, is_available, prep_time_min
       FROM food_items
       WHERE restaurant_id = $1
       ORDER BY is_popular DESC, is_available DESC, name ASC`,
      [restaurant.id]
    );

    return res.json({ restaurant, menu: itemsRes.rows });
  } catch (err) {
    return next(err);
  }
});

// GET /api/food-items?search=&category=&popular=
router.get('/food-items', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim().toLowerCase();
    const popular = req.query.popular === 'true';

    const conditions = ['fi.is_available = TRUE'];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(fi.name ILIKE $${idx} OR fi.description ILIKE $${idx} OR r.name ILIKE $${idx})`);
    }
    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`LOWER(c.slug) = $${params.length}`);
    }
    if (popular) {
      conditions.push(`fi.is_popular = TRUE`);
    }

    const { rows } = await query(
      `SELECT fi.id, fi.restaurant_id, fi.name, fi.description,
              fi.price::float AS price, fi.original_price::float AS original_price,
              fi.image_url, fi.is_popular, fi.is_vegetarian, fi.is_spicy, fi.is_available,
              r.name AS restaurant_name, r.slug AS restaurant_slug,
              r.rating::float AS restaurant_rating, r.delivery_time_min, r.delivery_time_max,
              c.name AS category_name, c.slug AS category_slug
       FROM food_items fi
       INNER JOIN restaurants r ON r.id = fi.restaurant_id
       LEFT JOIN categories c ON c.id = fi.category_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY fi.is_popular DESC, r.rating DESC, fi.name ASC
       LIMIT 60`,
      params
    );

    return res.json({ items: rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
