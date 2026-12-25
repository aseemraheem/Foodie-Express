// Live Pakistan-wide restaurant discovery via OpenStreetMap Overpass API + Photon fallback.
// Works for ANY coordinate in Pakistan (Sukkur, Multan, Hyderabad, Islamabad, Peshawar, Quetta, Gilgit, towns, etc.).
// Zero fake menus, prices, ratings, or phone numbers.

const { haversineKm, calculateDistanceDeliveryFee, estimateDeliveryTime } = require('./geo');

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const PHOTON_URL = 'https://photon.komoot.io/api/';

// Lightweight grid cache (~1km cells) to respect API quotas & speed up responses
const cache = new Map();
const TTL_MS = 1000 * 60 * 30; // 30 min for real non-empty results
const EMPTY_TTL_MS = 1000 * 60 * 1; // 1 min for empty/transient failures

function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  const ttl = entry.data.length > 0 ? TTL_MS : EMPTY_TTL_MS;
  if (Date.now() - entry.ts > ttl) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  if (cache.size > 300) {
    cache.delete(cache.keys().next().value);
  }
  cache.set(key, { data, ts: Date.now() });
}

function formatCuisine(raw, amenity) {
  if (raw) {
    return String(raw)
      .split(/[;,]/)
      .map((s) => s.trim().replace(/_/g, ' '))
      .filter(Boolean)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .slice(0, 3)
      .join(' · ');
  }
  if (amenity === 'fast_food') return 'Fast Food';
  if (amenity === 'cafe') return 'Cafe & Beverages';
  if (amenity === 'bakery') return 'Bakery & Sweets';
  return 'Restaurant';
}

function pickImageForCuisine(cuisine, amenity) {
  const c = String(cuisine || amenity || '').toLowerCase();
  if (c.includes('pizza')) return 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80';
  if (c.includes('burger') || c.includes('fast_food') || c.includes('fast food')) return 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80';
  if (c.includes('biryani') || c.includes('rice') || c.includes('indian') || c.includes('pakistani')) return 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80';
  if (c.includes('chinese') || c.includes('asian') || c.includes('noodle')) return 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80';
  if (c.includes('cafe') || c.includes('coffee') || c.includes('bakery') || c.includes('sweet')) return '/images/rest-cafe.jpg';
  if (c.includes('bbq') || c.includes('barbecue') || c.includes('kebab') || c.includes('grill')) return '/images/rest-bbq.jpg';
  return 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80';
}

function buildOsmRestaurant({ id, osmType, name, elLat, elLng, amenity, cuisineRaw, street, hood, city, phone, hours, userLat, userLng, safeRadius }) {
  const dist = haversineKm(userLat, userLng, elLat, elLng);
  if (dist === null || dist > safeRadius) return null;

  const cuisineType = formatCuisine(cuisineRaw, amenity);
  const fullAddr = [street, hood, city].filter(Boolean).join(', ') || city || 'Pakistan';
  const fee = calculateDistanceDeliveryFee({ baseFee: 90, perKmFee: 18, distanceKm: dist });
  const eta = estimateDeliveryTime(22, 38, dist);
  const img = pickImageForCuisine(cuisineRaw, amenity);
  const cleanType = osmType === 'way' || osmType === 'relation' ? osmType : 'node';
  const sourceUrl = `https://www.openstreetmap.org/${cleanType}/${id}`;
  const uid = `osm-${cleanType}-${id}`;

  const branchObj = {
    id: uid,
    restaurant_id: uid,
    branch_name: hood || city || 'Local Area',
    street_address: fullAddr,
    neighborhood: hood || '',
    city: city || 'Local Area',
    latitude: Number(elLat),
    longitude: Number(elLng),
    phone: phone || '',
    opening_hours: hours || 'Hours not published on OSM',
    delivery_radius_km: Math.max(8, safeRadius),
    base_delivery_fee: 90,
    per_km_fee: 18,
    min_order_amount: 0,
    is_primary: true,
    is_open: true,
    is_deliverable: false,
    verification_status: 'unverified',
    source_url: sourceUrl,
    distance_km: dist,
    is_within_radius: true,
    is_deliverable_here: false,
    dynamic_delivery_fee: fee,
    eta_min: eta.min,
    eta_max: eta.max,
  };

  return {
    id: uid,
    slug: uid,
    name,
    city: city || 'Local Area',
    description: `Real location mapped on OpenStreetMap (${city || 'Pakistan'}). Menu & online ordering are not yet verified by the owner — Foodie Express admin can onboard this restaurant.`,
    cuisine_type: cuisineType,
    image_url: img,
    cover_image_url: img,
    rating: 0,
    review_count: 0,
    delivery_time_min: eta.min,
    delivery_time_max: eta.max,
    delivery_fee: fee,
    min_order_amount: 0,
    address: fullAddr,
    phone: phone || '',
    is_featured: false,
    is_open: true,
    menu_count: 0,
    branches_count: 1,
    branch: branchObj,
    branches: [branchObj],
    distance_km: dist,
    delivery_radius_km: null,
    is_deliverable_here: false,
    dynamic_delivery_fee: fee,
    eta_min: eta.min,
    eta_max: eta.max,
    verification_status: 'unverified',
    source: 'osm_live',
    source_url: sourceUrl,
    menu: [],
  };
}

async function fetchOverpassSingle(endpoint, ql) {
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'User-Agent': 'FoodieExpressApp/2.0 (https://foodie-express-sage.vercel.app)',
    },
    body: `data=${encodeURIComponent(ql)}`,
    signal: AbortSignal.timeout(4500),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = await resp.json();
  if (!Array.isArray(json.elements) || json.elements.length === 0) {
    throw new Error('Empty elements');
  }
  return json.elements;
}

async function queryPhotonFallback({ lat, lng, safeRadius, cityHint }) {
  // Query Photon in parallel for restaurant & fast_food biased to the user's exact GPS coordinates
  const queries = ['restaurant', 'fast food', 'cafe'];
  const calls = queries.map(async (q) => {
    const url = `${PHOTON_URL}?q=${encodeURIComponent(q)}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&limit=25&lang=en`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'FoodieExpressApp/2.0 (https://foodie-express-sage.vercel.app)' },
      signal: AbortSignal.timeout(4000),
    });
    if (!resp.ok) return [];
    const data = await resp.json();
    return Array.isArray(data.features) ? data.features : [];
  });

  const settled = await Promise.allSettled(calls);
  const features = settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
  const out = [];

  for (const f of features) {
    const p = f.properties || {};
    const coords = f.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;
    const elLng = Number(coords[0]);
    const elLat = Number(coords[1]);
    if (!Number.isFinite(elLat) || !Number.isFinite(elLng)) continue;

    // Only keep actual food/drink venues
    const osmKey = String(p.osm_key || '');
    const osmVal = String(p.osm_value || '');
    if (osmKey !== 'amenity' || !['restaurant', 'fast_food', 'cafe', 'food_court', 'ice_cream'].includes(osmVal)) {
      continue;
    }

    const name = String(p.name || '').trim();
    if (!name) continue;

    const item = buildOsmRestaurant({
      id: p.osm_id || `${elLat.toFixed(4)}_${elLng.toFixed(4)}`,
      osmType: p.osm_type === 'W' ? 'way' : p.osm_type === 'R' ? 'relation' : 'node',
      name,
      elLat,
      elLng,
      amenity: osmVal,
      cuisineRaw: p.cuisine || '',
      street: [p.housenumber, p.street].filter(Boolean).join(' '),
      hood: p.district || p.suburb || p.locality || '',
      city: p.city || p.county || cityHint || 'Local Area',
      phone: '',
      hours: 'Hours not published on OSM',
      userLat: lat,
      userLng: lng,
      safeRadius,
    });
    if (item) out.push(item);
  }
  return out;
}

/**
 * Discover real restaurants/fast_food/cafes mapped in OpenStreetMap near (lat, lng).
 */
async function discoverNearbyOsm({ lat, lng, radiusKm = 5, cityHint = '', limit = 25 }) {
  const safeRadius = Math.max(1, Math.min(Number(radiusKm) || 5, 20));
  const queryRadius = Math.max(safeRadius, 5); // fetch >=5km so 3km zooms reuse cache cleanly
  const meters = Math.round(queryRadius * 1000);
  const key = `osm:${Number(lat).toFixed(2)},${Number(lng).toFixed(2)}:${queryRadius}`;

  const cached = getCache(key);
  if (cached) {
    return cached.filter((r) => (r.distance_km ?? 999) <= safeRadius).slice(0, limit);
  }

  const ql = `[out:json][timeout:4];
(
  node["amenity"~"^(restaurant|fast_food|cafe)$"]["name"](around:${meters},${lat},${lng});
  way["amenity"~"^(restaurant|fast_food|cafe)$"]["name"](around:${meters},${lat},${lng});
);
out center tags 45;`;

  let results = [];

  // Race Overpass mirrors in parallel for low latency
  try {
    const elements = await Promise.any(OVERPASS_ENDPOINTS.map((ep) => fetchOverpassSingle(ep, ql)));
    for (const el of elements) {
      const tags = el.tags || {};
      const name = String(tags.name || tags['name:en'] || '').trim();
      if (!name) continue;
      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (!Number.isFinite(Number(elLat)) || !Number.isFinite(Number(elLng))) continue;

      const item = buildOsmRestaurant({
        id: el.id,
        osmType: el.type,
        name,
        elLat,
        elLng,
        amenity: tags.amenity || 'restaurant',
        cuisineRaw: tags.cuisine || '',
        street: [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' '),
        hood: tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:district'] || '',
        city: tags['addr:city'] || cityHint || 'Local Area',
        phone: tags.phone || tags['contact:phone'] || '',
        hours: tags.opening_hours || 'Hours not published on OSM',
        userLat: lat,
        userLng: lng,
        safeRadius: queryRadius,
      });
      if (item) results.push(item);
    }
  } catch {
    // All Overpass mirrors failed or rate-limited — fall back to Photon immediately
  }

  // Fallback to Photon (fast OSM POI search) if Overpass returned empty
  if (results.length === 0) {
    try {
      results = await queryPhotonFallback({ lat, lng, safeRadius: queryRadius, cityHint });
    } catch {
      results = [];
    }
  }

  // Deduplicate by normalized name + rough grid
  const seen = new Set();
  const deduped = [];
  for (const r of results) {
    const normKey = `${r.name.toLowerCase().replace(/[^a-z0-9]/g, '')}:${Number(r.branch.latitude).toFixed(3)}`;
    if (seen.has(normKey)) continue;
    seen.add(normKey);
    deduped.push(r);
  }

  deduped.sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
  setCache(key, deduped);
  return deduped.filter((r) => (r.distance_km ?? 999) <= safeRadius).slice(0, limit);
}

module.exports = { discoverNearbyOsm };
