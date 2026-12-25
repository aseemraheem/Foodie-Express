const express = require('express');
const { query } = require('../config/db');
const { PROMO_CODES } = require('../utils/pricing');
const {
  haversineKm,
  calculateDistanceDeliveryFee,
  estimateDeliveryTime,
} = require('../utils/geo');
const { discoverNearbyOsm } = require('../utils/overpass');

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

// GET /api/restaurants?search=&category=&city=&neighborhood=&lat=&lng=&radius_km=&deliverable_only=&featured=&sort=&open=
router.get('/restaurants', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim().toLowerCase();
    const city = String(req.query.city || '').trim().toLowerCase();
    const neighborhood = String(req.query.neighborhood || '').trim().toLowerCase();
    const featured = req.query.featured === 'true';
    const openOnly = req.query.open === 'true';
    const deliverableOnly = req.query.deliverable_only === 'true';
    const includeMenu = req.query.include_menu === 'true';
    const sort = String(req.query.sort || 'nearest');

    const userLat = req.query.lat !== undefined && req.query.lat !== '' ? Number(req.query.lat) : null;
    const userLng = req.query.lng !== undefined && req.query.lng !== '' ? Number(req.query.lng) : null;
    const hasCoords = Number.isFinite(userLat) && Number.isFinite(userLng);
    const radiusKm = req.query.radius_km !== undefined && req.query.radius_km !== '' ? Number(req.query.radius_km) : null;

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(
        r.name ILIKE $${idx}
        OR r.cuisine_type ILIKE $${idx}
        OR r.description ILIKE $${idx}
        OR r.city ILIKE $${idx}
        OR EXISTS (
          SELECT 1 FROM restaurant_branches rb2
          WHERE rb2.restaurant_id = r.id
            AND (rb2.branch_name ILIKE $${idx} OR rb2.neighborhood ILIKE $${idx} OR rb2.street_address ILIKE $${idx})
        )
        OR EXISTS (
          SELECT 1 FROM food_items fi
          WHERE fi.restaurant_id = r.id AND fi.is_available = TRUE
            AND (fi.name ILIKE $${idx} OR fi.description ILIKE $${idx} OR fi.menu_section ILIKE $${idx})
        )
      )`);
    }

    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`LOWER(c.slug) = $${params.length}`);
    }

    // FIX: When user GPS coordinates are supplied, filter by REAL Haversine distance
    // instead of brittle city string matching (e.g., "Karachi Division" vs "Karachi").
    if (city && city !== 'all' && !hasCoords) {
      params.push(`%${city}%`);
      conditions.push(`(
        LOWER(r.city) ILIKE $${params.length}
        OR EXISTS (SELECT 1 FROM restaurant_branches rb3 WHERE rb3.restaurant_id = r.id AND LOWER(rb3.city) ILIKE $${params.length})
      )`);
    }

    if (neighborhood) {
      params.push(`%${neighborhood}%`);
      conditions.push(`(
        LOWER(r.address) ILIKE $${params.length}
        OR EXISTS (SELECT 1 FROM restaurant_branches rb4 WHERE rb4.restaurant_id = r.id AND LOWER(rb4.neighborhood) ILIKE $${params.length})
      )`);
    }

    if (featured) conditions.push(`r.is_featured = TRUE`);
    if (openOnly) conditions.push(`r.is_open = TRUE`);

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows: restRows } = await query(
      `SELECT r.id, r.name, r.slug, r.description, r.cuisine_type, r.image_url, r.cover_image_url,
              r.rating::float AS rating, r.review_count, r.delivery_time_min, r.delivery_time_max,
              r.delivery_fee::float AS delivery_fee, r.min_order_amount::float AS min_order_amount,
              r.address, r.phone, r.city, r.is_featured, r.is_open,
              r.verification_status, r.source_url, r.menu_source_url, r.verified_at,
              c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
              (SELECT COUNT(*)::int FROM food_items fi WHERE fi.restaurant_id = r.id AND fi.is_available = TRUE) AS menu_count
       FROM restaurants r
       LEFT JOIN categories c ON c.id = r.category_id
       ${whereClause}`,
      params
    );

    // Fetch all branches for matched restaurants
    const restIds = restRows.map((r) => r.id);
    let branchesByRest = new Map();
    if (restIds.length > 0) {
      const { rows: branchRows } = await query(
        `SELECT id, restaurant_id, branch_name, street_address, neighborhood, city,
                latitude, longitude, phone, opening_hours,
                delivery_radius_km::float AS delivery_radius_km,
                base_delivery_fee::float AS base_delivery_fee,
                per_km_fee::float AS per_km_fee,
                min_order_amount::float AS min_order_amount,
                is_primary, is_open, is_deliverable, verification_status, source_url, verified_at
         FROM restaurant_branches
         WHERE restaurant_id = ANY($1::uuid[])`,
        [restIds]
      );
      for (const b of branchRows) {
        if (!branchesByRest.has(b.restaurant_id)) branchesByRest.set(b.restaurant_id, []);
        branchesByRest.get(b.restaurant_id).push(b);
      }
    }

    // Fetch active delivery zone surcharges
    const { rows: zones } = await query(`SELECT city, neighborhood, surcharge::float AS surcharge FROM delivery_zones WHERE is_active = TRUE`);
    const zoneMap = new Map(zones.map((z) => [`${z.city.toLowerCase()}:${z.neighborhood.toLowerCase()}`, z.surcharge]));

    let enriched = restRows.map((r) => {
      const branches = (branchesByRest.get(r.id) || []).map((b) => {
        const dist = hasCoords ? haversineKm(userLat, userLng, b.latitude, b.longitude) : null;
        const surcharge = zoneMap.get(`${b.city.toLowerCase()}:${(b.neighborhood || '').toLowerCase()}`) || 0;
        const isDeliverable =
          b.is_deliverable && b.is_open && (dist === null ? true : dist <= Number(b.delivery_radius_km));
        const dynamicFee = calculateDistanceDeliveryFee({
          baseFee: b.base_delivery_fee,
          perKmFee: b.per_km_fee,
          distanceKm: dist,
          zoneSurcharge: surcharge,
        });
        const eta = estimateDeliveryTime(r.delivery_time_min, r.delivery_time_max, dist);
        return {
          ...b,
          distance_km: dist,
          is_within_radius: dist === null ? true : dist <= Number(b.delivery_radius_km),
          is_deliverable_here: isDeliverable,
          dynamic_delivery_fee: dynamicFee,
          eta_min: eta.min,
          eta_max: eta.max,
        };
      });

      // Pick nearest branch (or primary if no coords)
      let selectedBranch = null;
      if (branches.length > 0) {
        if (hasCoords) {
          selectedBranch = [...branches].sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999))[0];
        } else {
          selectedBranch = branches.find((b) => b.is_primary) || branches[0];
        }
      }

      const dist = selectedBranch ? selectedBranch.distance_km : null;
      const isDeliverableHere = selectedBranch ? selectedBranch.is_deliverable_here : r.is_open;
      const dynamicFee = selectedBranch ? selectedBranch.dynamic_delivery_fee : r.delivery_fee;
      const etaMin = selectedBranch ? selectedBranch.eta_min : r.delivery_time_min;
      const etaMax = selectedBranch ? selectedBranch.eta_max : r.delivery_time_max;

      return {
        ...r,
        branch: selectedBranch,
        branches,
        branches_count: branches.length,
        distance_km: dist,
        delivery_radius_km: selectedBranch ? selectedBranch.delivery_radius_km : null,
        is_deliverable_here: isDeliverableHere,
        dynamic_delivery_fee: dynamicFee,
        eta_min: etaMin,
        eta_max: etaMax,
      };
    });

    // Optional nearest-branch info even if radius filter yields 0 results
    const allWithDistance = [...enriched].sort((a, b) => (a.distance_km ?? 99999) - (b.distance_km ?? 99999));
    const closestDistanceKm = hasCoords && allWithDistance.length > 0 ? allWithDistance[0].distance_km : null;

    // Apply distance radius filter when user coordinates are provided
    if (hasCoords && Number.isFinite(radiusKm) && radiusKm > 0) {
      enriched = enriched.filter((r) => r.distance_km !== null && r.distance_km <= radiusKm);
    }

    if (deliverableOnly) {
      enriched = enriched.filter((r) => r.is_deliverable_here);
    }

    // Mark DB partner records explicitly
    const dbCount = enriched.length;
    enriched = enriched.map((r) => ({ ...r, source: 'db' }));

    // Pakistan-wide live OpenStreetMap Overpass discovery whenever coordinates are provided
    // (ensures Sukkur, Multan, Peshawar, Quetta, Hyderabad, Islamabad, Skardu, or ANY town in Pakistan works live!)
    let osmAdded = [];
    if (hasCoords && !deliverableOnly && !featured && dbCount < 15) {
      const osmRadius = Number.isFinite(radiusKm) && radiusKm > 0 ? Math.min(radiusKm, 20) : 8;
      try {
        const rawOsm = await discoverNearbyOsm({
          lat: userLat,
          lng: userLng,
          radiusKm: osmRadius,
          cityHint: req.query.city || '',
          limit: 30,
        });

        const categoryKeywords = {
          burgers: /burger|fast food|fried chicken|zinger|sandwich/i,
          pizza: /pizza|italian/i,
          biryani: /biryani|pulao|rice|pakistani|indian/i,
          'bbq-grill': /bbq|barbecue|grill|tikka|kebab|kabab|karahi|sajji/i,
          chinese: /chinese|asian|noodle|thai|wok|sushi/i,
          pakistani: /pakistani|desi|karahi|nihari|haleem|shinwari|restaurant|family/i,
          cafe: /cafe|coffee|tea|bakery|juice|beverage/i,
          desserts: /dessert|bakery|cake|sweet|mithai|ice cream|waffle/i,
          healthy: /salad|healthy|grill|subway|juice/i,
          mexican: /mexican|taco|burrito|wrap/i,
        };

        const searchLower = search.toLowerCase();
        const catRegex = category && category !== 'all' ? categoryKeywords[category] : null;

        const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const existingNorm = enriched.map((r) => ({
          key: normName(r.name),
          lat: r.branch?.latitude,
          lng: r.branch?.longitude,
        }));

        for (const item of rawOsm) {
          if (searchLower) {
            const hay = `${item.name} ${item.cuisine_type} ${item.address}`.toLowerCase();
            if (!hay.includes(searchLower)) continue;
          }
          if (catRegex) {
            const hay = `${item.name} ${item.cuisine_type}`;
            if (!catRegex.test(hay)) continue;
          }
          const ikey = normName(item.name);
          const isDup = existingNorm.some((e) => {
            if (!e.key || !ikey) return false;
            const nameMatch = e.key === ikey || e.key.includes(ikey) || ikey.includes(e.key);
            if (!nameMatch) return false;
            if (Number.isFinite(Number(e.lat)) && Number.isFinite(Number(e.lng))) {
              const d = haversineKm(e.lat, e.lng, item.branch.latitude, item.branch.longitude);
              return d !== null && d < 0.8;
            }
            return true;
          });
          if (!isDup) osmAdded.push(item);
        }

        if (osmAdded.length > 0) {
          enriched = [...enriched, ...osmAdded];
        }
      } catch {
        // Non-fatal: continue with DB results if Overpass is temporarily unreachable
      }
    }

    // Sorting
    enriched.sort((a, b) => {
      if (sort === 'nearest' && hasCoords) {
        return (a.distance_km ?? 99999) - (b.distance_km ?? 99999);
      }
      if (sort === 'rating') {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return b.review_count - a.review_count;
      }
      if (sort === 'popular') {
        if (b.is_featured !== a.is_featured) return b.is_featured ? 1 : -1;
        if ((b.source === 'db' ? 1 : 0) !== (a.source === 'db' ? 1 : 0)) return b.source === 'db' ? 1 : -1;
        return b.review_count - a.review_count;
      }
      if (sort === 'fastest') {
        return (a.eta_min ?? 99) - (b.eta_min ?? 99);
      }
      if (sort === 'delivery_fee') {
        return (a.dynamic_delivery_fee ?? 9999) - (b.dynamic_delivery_fee ?? 9999);
      }
      if (sort === 'name') {
        return a.name.localeCompare(b.name);
      }
      // Default: deliverable partners first, then featured, then nearest
      if (hasCoords && a.is_deliverable_here !== b.is_deliverable_here) {
        return a.is_deliverable_here ? -1 : 1;
      }
      if (hasCoords) {
        return (a.distance_km ?? 99999) - (b.distance_km ?? 99999);
      }
      return (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0) || b.rating - a.rating;
    });

    // Optional inline complete menu loading (DB partner restaurants only — OSM items already carry menu: [])
    const dbIdsForMenu = enriched.filter((r) => r.source === 'db').map((r) => r.id);
    if (includeMenu && dbIdsForMenu.length > 0) {
      const { rows: menuRows } = await query(
        `SELECT id, restaurant_id, name, description, price::float AS price,
                original_price::float AS original_price, image_url,
                is_popular, is_vegetarian, is_spicy, is_available,
                menu_section, is_verified, price_note
         FROM food_items
         WHERE restaurant_id = ANY($1::uuid[]) AND is_available = TRUE
         ORDER BY menu_section ASC, is_popular DESC, name ASC`,
        [dbIdsForMenu]
      );
      const menuItemIds = menuRows.map((m) => m.id);
      const custMap = new Map();
      if (menuItemIds.length > 0) {
        const custRes = await query(
          `SELECT id, food_item_id, group_name, selection_type, is_required, options, sort_order
           FROM menu_customizations
           WHERE food_item_id = ANY($1::uuid[])
           ORDER BY sort_order ASC`,
          [menuItemIds]
        );
        for (const c of custRes.rows) {
          if (!custMap.has(c.food_item_id)) custMap.set(c.food_item_id, []);
          custMap.get(c.food_item_id).push(c);
        }
      }
      const menuByRest = new Map();
      for (const m of menuRows) {
        if (!menuByRest.has(m.restaurant_id)) menuByRest.set(m.restaurant_id, []);
        menuByRest.get(m.restaurant_id).push({ ...m, customizations: custMap.get(m.id) || [] });
      }
      enriched = enriched.map((r) =>
        r.source === 'db' ? { ...r, menu: menuByRest.get(r.id) || [] } : r
      );
    }

    // Recompute closest distance across merged DB + OSM results
    const finalClosestKm =
      hasCoords && enriched.length > 0
        ? Math.min(...enriched.map((r) => r.distance_km ?? 99999), closestDistanceKm ?? 99999)
        : closestDistanceKm;

    return res.json({
      restaurants: enriched,
      total: enriched.length,
      db_count: dbCount,
      osm_count: osmAdded.length,
      source_summary: { db: dbCount, osm_live: osmAdded.length },
      closest_distance_km: Number.isFinite(finalClosestKm) && finalClosestKm < 99999 ? finalClosestKm : null,
      filtered_by_radius_km: hasCoords && Number.isFinite(radiusKm) && radiusKm > 0 ? radiusKm : null,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/restaurants/:idOrSlug?lat=&lng=&branch_id=
router.get('/restaurants/:idOrSlug', async (req, res, next) => {
  try {
    const key = String(req.params.idOrSlug).trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
    const userLat = req.query.lat !== undefined && req.query.lat !== '' ? Number(req.query.lat) : null;
    const userLng = req.query.lng !== undefined && req.query.lng !== '' ? Number(req.query.lng) : null;
    const hasCoords = Number.isFinite(userLat) && Number.isFinite(userLng);

    const { rows } = await query(
      `SELECT r.id, r.name, r.slug, r.description, r.cuisine_type, r.image_url, r.cover_image_url,
              r.rating::float AS rating, r.review_count, r.delivery_time_min, r.delivery_time_max,
              r.delivery_fee::float AS delivery_fee, r.min_order_amount::float AS min_order_amount,
              r.address, r.phone, r.city, r.is_featured, r.is_open,
              r.verification_status, r.source_url, r.menu_source_url, r.verified_at, r.menu_verified_at,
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

    const [branchesRes, itemsRes, reviewsRes] = await Promise.all([
      query(
        `SELECT id, restaurant_id, branch_name, street_address, neighborhood, city,
                latitude, longitude, phone, opening_hours,
                delivery_radius_km::float AS delivery_radius_km,
                base_delivery_fee::float AS base_delivery_fee,
                per_km_fee::float AS per_km_fee,
                min_order_amount::float AS min_order_amount,
                is_primary, is_open, is_deliverable, verification_status, source_url, verified_at
         FROM restaurant_branches
         WHERE restaurant_id = $1
         ORDER BY is_primary DESC, branch_name ASC`,
        [restaurant.id]
      ),
      query(
        `SELECT id, restaurant_id, category_id, name, description,
                price::float AS price, original_price::float AS original_price,
                image_url, is_popular, is_vegetarian, is_spicy, is_available, prep_time_min,
                menu_section, is_verified, price_note, source_url, verified_at
         FROM food_items
         WHERE restaurant_id = $1
         ORDER BY menu_section ASC, is_popular DESC, is_available DESC, name ASC`,
        [restaurant.id]
      ),
      query(
        `SELECT rv.id, rv.rating, rv.comment, rv.is_verified_purchase, rv.created_at,
                u.full_name AS customer_name
         FROM reviews rv
         INNER JOIN users u ON u.id = rv.user_id
         WHERE rv.restaurant_id = $1
         ORDER BY rv.created_at DESC
         LIMIT 20`,
        [restaurant.id]
      ),
    ]);

    // Load customizations for all menu items
    const itemIds = itemsRes.rows.map((i) => i.id);
    const custMap = new Map();
    if (itemIds.length > 0) {
      const custRes = await query(
        `SELECT id, food_item_id, group_name, selection_type, is_required, options, sort_order
         FROM menu_customizations
         WHERE food_item_id = ANY($1::uuid[])
         ORDER BY sort_order ASC, group_name ASC`,
        [itemIds]
      );
      for (const c of custRes.rows) {
        if (!custMap.has(c.food_item_id)) custMap.set(c.food_item_id, []);
        custMap.get(c.food_item_id).push(c);
      }
    }

    const branches = branchesRes.rows.map((b) => {
      const dist = hasCoords ? haversineKm(userLat, userLng, b.latitude, b.longitude) : null;
      const isWithin = dist === null ? true : dist <= Number(b.delivery_radius_km);
      const isDeliverable = b.is_deliverable && b.is_open && isWithin;
      const dynamicFee = calculateDistanceDeliveryFee({
        baseFee: b.base_delivery_fee,
        perKmFee: b.per_km_fee,
        distanceKm: dist,
      });
      const eta = estimateDeliveryTime(restaurant.delivery_time_min, restaurant.delivery_time_max, dist);
      return {
        ...b,
        distance_km: dist,
        is_within_radius: isWithin,
        is_deliverable_here: isDeliverable,
        dynamic_delivery_fee: dynamicFee,
        eta_min: eta.min,
        eta_max: eta.max,
      };
    });

    const menu = itemsRes.rows.map((item) => ({
      ...item,
      customizations: custMap.get(item.id) || [],
    }));

    return res.json({
      restaurant,
      branches,
      menu,
      reviews: reviewsRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/food-items?search=&category=&popular=&city=
router.get('/food-items', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim().toLowerCase();
    const city = String(req.query.city || '').trim().toLowerCase();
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
    if (city && city !== 'all') {
      params.push(city);
      conditions.push(`LOWER(r.city) = $${params.length}`);
    }
    if (popular) {
      conditions.push(`fi.is_popular = TRUE`);
    }

    const { rows } = await query(
      `SELECT fi.id, fi.restaurant_id, fi.name, fi.description,
              fi.price::float AS price, fi.original_price::float AS original_price,
              fi.image_url, fi.is_popular, fi.is_vegetarian, fi.is_spicy, fi.is_available,
              fi.menu_section, fi.is_verified, fi.price_note,
              r.name AS restaurant_name, r.slug AS restaurant_slug, r.city AS restaurant_city,
              r.rating::float AS restaurant_rating, r.review_count AS restaurant_review_count,
              r.delivery_time_min, r.delivery_time_max,
              c.name AS category_name, c.slug AS category_slug
       FROM food_items fi
       INNER JOIN restaurants r ON r.id = fi.restaurant_id
       LEFT JOIN categories c ON c.id = fi.category_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY fi.is_popular DESC, fi.is_verified DESC, r.rating DESC, fi.name ASC
       LIMIT 60`,
      params
    );

    return res.json({ items: rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
