const express = require('express');
const { query } = require('../config/db');
const { PAKISTAN_CITIES, detectNearestCity } = require('../utils/geo');

const router = express.Router();

// Lightweight in-memory geocode cache (reduces Nominatim quota usage)
const geoCache = new Map();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

function getCached(key) {
  const entry = geoCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    geoCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data) {
  if (geoCache.size > 500) {
    const firstKey = geoCache.keys().next().value;
    geoCache.delete(firstKey);
  }
  geoCache.set(key, { data, ts: Date.now() });
}

// GET /api/locations/cities
router.get('/cities', (_req, res) => {
  return res.json({ cities: PAKISTAN_CITIES });
});

// GET /api/locations/zones
router.get('/zones', async (req, res, next) => {
  try {
    const city = String(req.query.city || '').trim().toLowerCase();
    const { rows } = await query(
      `SELECT id, city, neighborhood, center_lat, center_lng,
              radius_km::float AS radius_km, base_fee_override::float AS base_fee_override,
              surcharge::float AS surcharge, is_active
       FROM delivery_zones
       WHERE is_active = TRUE ${city ? 'AND LOWER(city) = $1' : ''}
       ORDER BY city ASC, neighborhood ASC`,
      city ? [city] : []
    );
    return res.json({ zones: rows });
  } catch (err) {
    return next(err);
  }
});

// GET /api/locations/reverse?lat=&lng= (OpenStreetMap Nominatim reverse geocoding)
router.get('/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
  }

  const key = `rev:${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = getCached(key);
  if (cached) return res.json(cached);

  const fallback = detectNearestCity(lat, lng);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=16&addressdetails=1`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent': 'FoodieExpressApp/2.0 (https://foodie-express-sage.vercel.app)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!resp.ok) {
      throw new Error(`Nominatim returned ${resp.status}`);
    }
    const json = await resp.json();
    const addr = json.address || {};
    const rawCity =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.county ||
      addr.state_district ||
      fallback?.city ||
      '';
    const city = fallback?.city || rawCity.replace(/\s+(Division|District|City|Cantonment|Tehsil)$/i, '').trim() || 'Detected Location';
    const neighborhood =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.city_district ||
      addr.road ||
      fallback?.neighborhood ||
      '';

    const payload = {
      lat,
      lng,
      city,
      neighborhood,
      display_name: json.display_name || `${neighborhood ? `${neighborhood}, ` : ''}${city}`,
      source: 'nominatim',
      supported_city_match: fallback?.city || null,
    };
    setCached(key, payload);
    return res.json(payload);
  } catch {
    const payload = {
      lat,
      lng,
      city: fallback?.city || 'Unknown',
      neighborhood: fallback?.neighborhood || '',
      display_name: fallback ? `${fallback.neighborhood}, ${fallback.city}` : `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      source: 'nearest_city_fallback',
      supported_city_match: fallback?.city || null,
    };
    setCached(key, payload);
    return res.json(payload);
  }
});

// GET /api/locations/search?q= (Forward geocoding scoped to Pakistan)
router.get('/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ results: [] });

  const key = `search:${q.toLowerCase()}`;
  const cached = getCached(key);
  if (cached) return res.json({ results: cached });

  // Also check local Pakistan city/neighborhood presets first for instant UX
  const localMatches = [];
  const lower = q.toLowerCase();
  for (const c of PAKISTAN_CITIES) {
    if (c.name.toLowerCase().includes(lower)) {
      localMatches.push({
        label: `${c.name}, ${c.province}`,
        city: c.name,
        neighborhood: c.defaultNeighborhood,
        lat: c.lat,
        lng: c.lng,
        source: 'preset',
      });
    }
    for (const h of c.neighborhoods) {
      if (h.name.toLowerCase().includes(lower)) {
        localMatches.push({
          label: `${h.name}, ${c.name}`,
          city: c.name,
          neighborhood: h.name,
          lat: h.lat,
          lng: h.lng,
          source: 'preset',
        });
      }
    }
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=pk&limit=5&addressdetails=1`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent': 'FoodieExpressApp/2.0 (https://foodie-express-sage.vercel.app)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) throw new Error('Geocoder unavailable');
    const data = await resp.json();
    const remoteMatches = (Array.isArray(data) ? data : []).map((item) => {
      const a = item.address || {};
      const rawC = a.city || a.town || a.village || a.county || a.state_district || '';
      const city = rawC.replace(/\s+(Division|District|City|Cantonment|Tehsil)$/i, '').trim() || String(item.name || q);
      const neighborhood = a.suburb || a.neighbourhood || a.quarter || a.road || '';
      return {
        label: item.display_name,
        city,
        neighborhood,
        lat: Number(item.lat),
        lng: Number(item.lon),
        source: 'nominatim',
      };
    });
    const combined = [...localMatches.slice(0, 4), ...remoteMatches].slice(0, 8);
    setCached(key, combined);
    return res.json({ results: combined });
  } catch {
    return res.json({ results: localMatches.slice(0, 8) });
  }
});

module.exports = router;
