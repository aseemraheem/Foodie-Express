// Geographic distance, delivery coverage, ETA, and Pakistani city presets

const PAKISTAN_CITIES = [
  {
    name: 'Karachi',
    province: 'Sindh',
    lat: 24.8607,
    lng: 67.0011,
    defaultNeighborhood: 'Clifton',
    neighborhoods: [
      { name: 'Clifton', lat: 24.8138, lng: 67.0300 },
      { name: 'DHA Phase 5 & 6', lat: 24.7986, lng: 67.0490 },
      { name: 'DHA Phase 8 (Do Darya)', lat: 24.7570, lng: 67.0680 },
      { name: 'SMCHS / PECHS', lat: 24.8631, lng: 67.0549 },
      { name: 'Shahrah-e-Faisal / M.A.C.H.S.', lat: 24.8723, lng: 67.0908 },
      { name: 'Gulshan-e-Iqbal', lat: 24.9074, lng: 67.0827 },
      { name: 'Saddar', lat: 24.8621, lng: 67.0295 },
      { name: 'Tariq Road', lat: 24.8768, lng: 67.0627 },
      { name: 'Garden West', lat: 24.8705, lng: 67.0227 },
      { name: 'Korangi', lat: 24.8355, lng: 67.1292 },
      { name: 'North Nazimabad', lat: 24.9372, lng: 67.0424 },
      { name: 'Gulistan-e-Jauhar', lat: 24.9180, lng: 67.1260 },
    ],
  },
  {
    name: 'Lahore',
    province: 'Punjab',
    lat: 31.5204,
    lng: 74.3587,
    defaultNeighborhood: 'Gulberg III',
    neighborhoods: [
      { name: 'Gulberg III', lat: 31.5102, lng: 74.3441 },
      { name: 'MM Alam Road', lat: 31.5125, lng: 74.3519 },
      { name: 'DHA Phase 5', lat: 31.4648, lng: 74.4070 },
      { name: 'Model Town', lat: 31.4838, lng: 74.3168 },
      { name: 'Johar Town', lat: 31.4697, lng: 74.2728 },
      { name: 'Cavalry Ground', lat: 31.4986, lng: 74.3665 },
    ],
  },
  {
    name: 'Islamabad',
    province: 'ICT',
    lat: 33.6844,
    lng: 73.0479,
    defaultNeighborhood: 'F-7 Markaz',
    neighborhoods: [
      { name: 'F-7 Markaz', lat: 33.7215, lng: 73.0561 },
      { name: 'F-6 Markaz', lat: 33.7305, lng: 73.0764 },
      { name: 'Blue Area', lat: 33.7117, lng: 73.0637 },
      { name: 'G-9 Markaz', lat: 33.6889, lng: 73.0309 },
    ],
  },
  {
    name: 'Rawalpindi',
    province: 'Punjab',
    lat: 33.5651,
    lng: 73.0169,
    defaultNeighborhood: 'Saddar',
    neighborhoods: [
      { name: 'Saddar', lat: 33.5973, lng: 73.0515 },
      { name: 'Bahria Town', lat: 33.5240, lng: 73.1120 },
    ],
  },
  {
    name: 'Faisalabad',
    province: 'Punjab',
    lat: 31.4504,
    lng: 73.1350,
    defaultNeighborhood: 'D Ground',
    neighborhoods: [{ name: 'D Ground', lat: 31.4060, lng: 73.1050 }],
  },
  {
    name: 'Multan',
    province: 'Punjab',
    lat: 30.1575,
    lng: 71.5249,
    defaultNeighborhood: 'Gulgasht Colony',
    neighborhoods: [{ name: 'Gulgasht Colony', lat: 30.2219, lng: 71.4716 }],
  },
  {
    name: 'Peshawar',
    province: 'KPK',
    lat: 34.0151,
    lng: 71.5249,
    defaultNeighborhood: 'University Town',
    neighborhoods: [{ name: 'University Town', lat: 33.9999, lng: 71.4872 }],
  },
  {
    name: 'Quetta',
    province: 'Balochistan',
    lat: 30.1798,
    lng: 66.9750,
    defaultNeighborhood: 'Jinnah Road',
    neighborhoods: [{ name: 'Jinnah Road', lat: 30.1950, lng: 67.0110 }],
  },
];

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance in kilometers, rounded to 2 decimals.
 */
function haversineKm(lat1, lng1, lat2, lng2) {
  if (
    lat1 == null || lng1 == null || lat2 == null || lng2 == null ||
    !Number.isFinite(Number(lat1)) || !Number.isFinite(Number(lng1)) ||
    !Number.isFinite(Number(lat2)) || !Number.isFinite(Number(lng2))
  ) {
    return null;
  }
  const R = 6371; // Earth radius km
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

/**
 * Estimate delivery fee dynamically based on branch rules & distance.
 */
function calculateDistanceDeliveryFee({
  baseFee = 99,
  perKmFee = 20,
  distanceKm = null,
  zoneSurcharge = 0,
}) {
  const base = Number(baseFee || 0);
  if (distanceKm == null || !Number.isFinite(Number(distanceKm))) {
    return Math.round((base + Number(zoneSurcharge || 0)) * 100) / 100;
  }
  // First 2 km included in base fee; per-km rate beyond 2 km
  const extraKm = Math.max(0, Number(distanceKm) - 2);
  const total = base + extraKm * Number(perKmFee || 0) + Number(zoneSurcharge || 0);
  return Math.round(Math.min(total, 650)); // sensible cap
}

/**
 * Estimate delivery ETA window based on prep time and distance.
 */
function estimateDeliveryTime(prepMin = 20, prepMax = 35, distanceKm = null) {
  if (distanceKm == null || !Number.isFinite(Number(distanceKm))) {
    return { min: Number(prepMin), max: Number(prepMax) };
  }
  // ~3 min per km city traffic travel buffer
  const travel = Math.round(Number(distanceKm) * 3);
  return {
    min: Math.max(15, Math.round(Number(prepMin) * 0.8 + travel)),
    max: Math.max(25, Math.round(Number(prepMax) * 0.8 + travel + 10)),
  };
}

/**
 * Guess closest supported Pakistani city by coordinates.
 */
function detectNearestCity(lat, lng) {
  let best = PAKISTAN_CITIES[0];
  let bestDist = Infinity;
  for (const city of PAKISTAN_CITIES) {
    const d = haversineKm(lat, lng, city.lat, city.lng);
    if (d !== null && d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  if (bestDist > 80) {
    return null;
  }
  let nearestHood = best.defaultNeighborhood;
  let hoodDist = Infinity;
  for (const h of best.neighborhoods) {
    const d = haversineKm(lat, lng, h.lat, h.lng);
    if (d !== null && d < hoodDist) {
      hoodDist = d;
      nearestHood = h.name;
    }
  }
  return { city: best.name, neighborhood: nearestHood, distance_km: bestDist };
}

module.exports = {
  PAKISTAN_CITIES,
  haversineKm,
  calculateDistanceDeliveryFee,
  estimateDeliveryTime,
  detectNearestCity,
};
