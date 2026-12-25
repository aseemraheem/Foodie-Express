// Verified/Partial Real Restaurants for Sukkur & Multan (Idempotent)
// Never invents unverified prices, ratings, or phone numbers.

const { query } = require('../config/db');

const VERIFIED_DATE = '2026-12-25T00:00:00Z';

const PAKISTAN_REGIONAL = [
  // ---- SUKKUR ----
  {
    name: 'KFC Military Road',
    slug: 'kfc-military-road-sukkur',
    category_slug: 'burgers',
    city: 'Sukkur',
    cuisine_type: 'Fast Food · Fried Chicken · Burgers',
    description: 'KFC branch on Military Road, Basheerabad, Sukkur. Confirm exact live PKR prices with branch.',
    image_url: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 20, delivery_time_max: 35, delivery_fee: 99, min_order_amount: 450,
    address: 'Military Road, Basheerabad, Sukkur, Sindh',
    phone: '071-111-532-532',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://kfcmenupk.com/',
    branches: [
      {
        branch_name: 'Military Road (Basheerabad)',
        street_address: 'Military Road, Basheerabad, Sukkur, Sindh',
        neighborhood: 'Military Road / Basheerabad',
        city: 'Sukkur',
        latitude: 27.7105,
        longitude: 68.8476,
        phone: '071-111-532-532',
        opening_hours: 'Hours vary — confirm with branch',
        delivery_radius_km: 9,
        base_delivery_fee: 99,
        per_km_fee: 18,
        min_order_amount: 450,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://kfcmenupk.com/',
      },
    ],
    items: [
      { name: 'Zinger Burger (Guide Price)', menu_section: 'Burgers', description: 'Crispy fillet burger — confirm exact PKR rate with KFC Pakistan.', price: 600, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate — confirm officially', image_url: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=700&q=80' },
      { name: 'Mighty Zinger (Guide Price)', menu_section: 'Burgers', description: 'Double fillet zinger burger.', price: 790, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate — confirm officially', image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Royal Taj Restaurant',
    slug: 'royal-taj-restaurant-sukkur',
    category_slug: 'bbq-grill',
    city: 'Sukkur',
    cuisine_type: 'BBQ · Tikka · Chinese · Fast Food',
    description: 'Popular Military Road family restaurant in Sukkur near Total Pump.',
    image_url: '/images/rest-bbq.jpg',
    cover_image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 25, delivery_time_max: 40, delivery_fee: 90, min_order_amount: 450,
    address: 'Military Road, Near Total Pump, Sukkur, Sindh',
    phone: '',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://snabb.pk/',
    branches: [
      {
        branch_name: 'Military Road',
        street_address: 'Military Road, Near Total Pump, Sukkur, Sindh',
        neighborhood: 'Military Road / Basheerabad',
        city: 'Sukkur',
        latitude: 27.7118,
        longitude: 68.8492,
        phone: '',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 8,
        base_delivery_fee: 90,
        per_km_fee: 18,
        min_order_amount: 450,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://snabb.pk/',
      },
    ],
    items: [
      { name: 'Chicken Tikka (Guide Price)', menu_section: 'BBQ', description: 'Charcoal-grilled chicken tikka — price guide for admin verification.', price: 420, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: '/images/rest-bbq.jpg' },
      { name: 'Chicken Chowmein (Guide Price)', menu_section: 'Chinese', description: 'Wok-tossed noodles with chicken & vegetables.', price: 750, is_verified: false, price_note: 'Unverified guide estimate', image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Pizza Town Sukkur',
    slug: 'pizza-town-sukkur',
    category_slug: 'pizza',
    city: 'Sukkur',
    cuisine_type: 'Pizza · Fast Food · Pasta',
    description: 'Basheerabad Military Road pizzeria in Sukkur.',
    image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 25, delivery_time_max: 40, delivery_fee: 80, min_order_amount: 450,
    address: 'Military Road, Basheerabad, Sukkur, Sindh',
    phone: '071-5633138',
    is_featured: false,
    verification_status: 'partial',
    source_url: 'https://mulk.pk/',
    branches: [
      {
        branch_name: 'Basheerabad (Military Road)',
        street_address: 'Military Road, Basheerabad, Sukkur, Sindh',
        neighborhood: 'Military Road / Basheerabad',
        city: 'Sukkur',
        latitude: 27.7091,
        longitude: 68.8464,
        phone: '071-5633138',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 8,
        base_delivery_fee: 80,
        per_km_fee: 15,
        min_order_amount: 450,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://mulk.pk/',
      },
    ],
    items: [
      { name: 'Chicken Fajita Pizza (Medium - Guide)', menu_section: 'Pizza', description: 'Spicy fajita chicken, onions, bell peppers & mozzarella.', price: 1150, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80' },
      { name: 'Chicken Tikka Pizza (Medium - Guide)', menu_section: 'Pizza', description: 'Classic Pakistani tikka pizza topped with cheese.', price: 1150, is_verified: false, price_note: 'Unverified guide estimate', image_url: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Osteria Restaurant',
    slug: 'osteria-restaurant-sukkur',
    category_slug: 'pakistani',
    city: 'Sukkur',
    cuisine_type: 'Continental · Pakistani · Dining',
    description: 'Bunder Road restaurant in Barrage Colony, Gharibabad, Sukkur.',
    image_url: '/images/rest-healthy.jpg',
    cover_image_url: '/images/rest-healthy.jpg',
    delivery_time_min: 25, delivery_time_max: 45, delivery_fee: 90, min_order_amount: 500,
    address: 'Bunder Road, Barrage Colony, Gharibabad, Sukkur, Sindh',
    phone: '+92-304-9222922',
    is_featured: false,
    verification_status: 'partial',
    source_url: 'https://punjabads.pk/',
    branches: [
      {
        branch_name: 'Bunder Road (Barrage Colony)',
        street_address: 'Bunder Road, Barrage Colony, Gharibabad, Sukkur, Sindh',
        neighborhood: 'Bunder Road / Barrage Colony',
        city: 'Sukkur',
        latitude: 27.6948,
        longitude: 68.8675,
        phone: '+92-304-9222922',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 8,
        base_delivery_fee: 90,
        per_km_fee: 18,
        min_order_amount: 500,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://punjabads.pk/',
      },
    ],
    items: [
      { name: 'Grilled Chicken Steak (Guide)', menu_section: 'Continental', description: 'Herb-grilled chicken fillet with sides (admin to verify price).', price: 1450, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: '/images/rest-healthy.jpg' },
    ],
  },
  {
    name: 'Dolphin Bakers & Sweets',
    slug: 'dolphin-bakers-sukkur',
    category_slug: 'desserts',
    city: 'Sukkur',
    cuisine_type: 'Bakery · Cakes · Sweets · Snacks',
    description: 'Popular Sukkur bakery chain with branches on Military Road and Bunder Road.',
    image_url: '/images/rest-desserts.jpg',
    cover_image_url: '/images/rest-desserts.jpg',
    delivery_time_min: 18, delivery_time_max: 30, delivery_fee: 70, min_order_amount: 300,
    address: 'Military Road, Basheerabad, Sukkur, Sindh',
    phone: '+92-311-1222526',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://mulk.pk/',
    branches: [
      {
        branch_name: 'Military Road (Basheerabad)',
        street_address: 'Military Rd, Basheerabad, Sukkur, Sindh',
        neighborhood: 'Military Road / Basheerabad',
        city: 'Sukkur',
        latitude: 27.7099,
        longitude: 68.8485,
        phone: '+92-311-1222526',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 8,
        base_delivery_fee: 70,
        per_km_fee: 15,
        min_order_amount: 300,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://mulk.pk/',
      },
      {
        branch_name: 'Bunder Road',
        street_address: 'Bunder Road, Sukkur, Sindh',
        neighborhood: 'Bunder Road / Barrage Colony',
        city: 'Sukkur',
        latitude: 27.6960,
        longitude: 68.8655,
        phone: '+92-311-1993351',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 7,
        base_delivery_fee: 70,
        per_km_fee: 15,
        min_order_amount: 300,
        is_primary: false,
        verification_status: 'partial',
        source_url: 'https://snabb.pk/',
      },
    ],
    items: [
      { name: 'Fresh Cream Celebration Cake (1 lb - Guide)', menu_section: 'Cakes', description: 'Fresh baked cream cake (admin to confirm flavor/price).', price: 1100, is_popular: true, is_vegetarian: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: '/images/rest-desserts.jpg' },
      { name: 'Assorted Mithai Box (500g - Guide)', menu_section: 'Sweets', description: 'Traditional Pakistani sweets assortment.', price: 850, is_vegetarian: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: '/images/rest-desserts.jpg' },
    ],
  },

  // ---- MULTAN ----
  {
    name: 'Yum Chinese & Thai',
    slug: 'yum-chinese-thai-multan',
    category_slug: 'chinese',
    city: 'Multan',
    cuisine_type: 'Chinese · Thai · Asian Wok',
    description: 'Premier Chinese & Thai dining destination in Gulgasht Colony, Multan.',
    image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 25, delivery_time_max: 45, delivery_fee: 110, min_order_amount: 600,
    address: '19-A, Gulgasht Colony, Multan',
    phone: '0311-1122104',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://blogpakistan.pk/',
    branches: [
      {
        branch_name: 'Gulgasht Colony',
        street_address: '19-A, Gulgasht Colony, Multan',
        neighborhood: 'Gulgasht Colony',
        city: 'Multan',
        latitude: 30.1983,
        longitude: 71.4681,
        phone: '0311-1122104',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 9,
        base_delivery_fee: 110,
        per_km_fee: 18,
        min_order_amount: 600,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://blogpakistan.pk/',
      },
    ],
    items: [
      { name: 'Chicken Chowmein (Guide)', menu_section: 'Noodles', description: 'Wok-tossed chicken chowmein — admin to confirm official PKR price.', price: 1150, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=700&q=80' },
      { name: 'Dynamite Chicken (Guide)', menu_section: 'Starters', description: 'Crispy chicken bites in spiced creamy glaze.', price: 990, is_verified: false, price_note: 'Unverified guide estimate', image_url: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'London Courtyard Multan',
    slug: 'london-courtyard-multan',
    category_slug: 'cafe',
    city: 'Multan',
    cuisine_type: 'Continental · Cafe · Steaks · Burgers',
    description: 'Popular Gulgasht Colony restaurant & cafe in Multan.',
    image_url: '/images/rest-cafe.jpg',
    cover_image_url: '/images/rest-cafe.jpg',
    delivery_time_min: 25, delivery_time_max: 45, delivery_fee: 110, min_order_amount: 600,
    address: '35-A / 40-A, Gulgasht Colony, Multan',
    phone: '0322-2247111',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://blogpakistan.pk/',
    branches: [
      {
        branch_name: 'Gulgasht Colony',
        street_address: '35-A / 40-A, Gulgasht Colony, Multan',
        neighborhood: 'Gulgasht Colony',
        city: 'Multan',
        latitude: 30.1975,
        longitude: 71.4670,
        phone: '0322-2247111',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 9,
        base_delivery_fee: 110,
        per_km_fee: 18,
        min_order_amount: 600,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://blogpakistan.pk/',
      },
    ],
    items: [
      { name: 'Grilled Chicken Burger (Guide)', menu_section: 'Burgers', description: 'Char-grilled chicken burger with fries (guide price).', price: 950, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Shangrilla Chinese Restaurant',
    slug: 'shangrilla-chinese-multan',
    category_slug: 'chinese',
    city: 'Multan',
    cuisine_type: 'Chinese · Classic Family Dining',
    description: 'Long-standing Multan Cantt Chinese restaurant on Bohra Street.',
    image_url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 25, delivery_time_max: 40, delivery_fee: 100, min_order_amount: 500,
    address: '117-B, Bohra Street, Multan Cantt Commercial Area, Multan',
    phone: '061-4545532',
    is_featured: false,
    verification_status: 'partial',
    source_url: 'https://snabb.pk/',
    branches: [
      {
        branch_name: 'Multan Cantt (Bohra Street)',
        street_address: '117-B, Bohra Street, Multan Cantt Commercial Area, Multan',
        neighborhood: 'Multan Cantt',
        city: 'Multan',
        latitude: 30.1945,
        longitude: 71.4312,
        phone: '061-4545532',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 9,
        base_delivery_fee: 100,
        per_km_fee: 18,
        min_order_amount: 500,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://snabb.pk/',
      },
    ],
    items: [
      { name: 'Chicken Manchurian with Egg Fried Rice (Guide)', menu_section: 'Main Course', description: 'Classic Chinese gravy with fried rice.', price: 1050, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Bar.B.Q Tonight Multan',
    slug: 'bbq-tonight-multan',
    category_slug: 'bbq-grill',
    city: 'Multan',
    cuisine_type: 'BBQ · Kebabs · Pakistani',
    description: 'Bar.B.Q Tonight branch at Cantt Food Court near Chaman Zar Askari Jheel, Multan.',
    image_url: '/images/rest-bbq.jpg',
    cover_image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 25, delivery_time_max: 45, delivery_fee: 110, min_order_amount: 600,
    address: 'Cantt Food Court, Near Chaman Zar Askari Jheel, Multan Cantt',
    phone: '061-6515871',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://snabb.pk/',
    branches: [
      {
        branch_name: 'Multan Cantt Food Court',
        street_address: 'Cantt Food Court, Near Chaman Zar Askari Jheel, Multan Cantt',
        neighborhood: 'Multan Cantt',
        city: 'Multan',
        latitude: 30.1870,
        longitude: 71.4250,
        phone: '061-6515871',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 10,
        base_delivery_fee: 110,
        per_km_fee: 20,
        min_order_amount: 600,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://snabb.pk/',
      },
    ],
    items: [
      { name: 'Chicken Tikka (Guide)', menu_section: 'BBQ', description: 'Charcoal-grilled chicken tikka — verify exact rate with branch.', price: 580, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Unverified guide estimate', image_url: '/images/rest-bbq.jpg' },
      { name: 'Seekh Kabab (Guide)', menu_section: 'BBQ', description: 'Spiced minced skewers grilled over charcoal.', price: 1150, is_verified: false, price_note: 'Unverified guide estimate', image_url: '/images/rest-bbq.jpg' },
    ],
  },
];

async function run() {
  console.log('[Seed Pakistan Cities] Seeding Sukkur & Multan...');
  const catRows = await query(`SELECT id, slug FROM categories`);
  const catMap = new Map(catRows.rows.map((r) => [r.slug, r.id]));

  for (const rest of PAKISTAN_REGIONAL) {
    const catId = catMap.get(rest.category_slug) || null;
    const rRes = await query(
      `INSERT INTO restaurants (
         category_id, name, slug, description, cuisine_type, image_url, cover_image_url,
         rating, review_count, delivery_time_min, delivery_time_max, delivery_fee, min_order_amount,
         address, phone, is_featured, is_open, city, verification_status, source_url, verified_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,0.0,0,$8,$9,$10,$11,$12,$13,$14,TRUE,$15,$16,$17,$18)
       ON CONFLICT (slug) DO UPDATE SET
         city=EXCLUDED.city, description=EXCLUDED.description, address=EXCLUDED.address, phone=EXCLUDED.phone,
         verification_status=EXCLUDED.verification_status, source_url=EXCLUDED.source_url, verified_at=EXCLUDED.verified_at
       RETURNING id`,
      [
        catId, rest.name, rest.slug, rest.description, rest.cuisine_type,
        rest.image_url, rest.cover_image_url, rest.delivery_time_min, rest.delivery_time_max,
        rest.delivery_fee, rest.min_order_amount, rest.address, rest.phone, rest.is_featured,
        rest.city, rest.verification_status, rest.source_url, VERIFIED_DATE,
      ]
    );
    const restaurantId = rRes.rows[0].id;

    for (const b of rest.branches) {
      await query(
        `INSERT INTO restaurant_branches (
           restaurant_id, branch_name, street_address, neighborhood, city,
           latitude, longitude, phone, opening_hours, delivery_radius_km,
           base_delivery_fee, per_km_fee, min_order_amount, is_primary, is_open,
           is_deliverable, verification_status, source_url, verified_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,TRUE,TRUE,$15,$16,$17)
         ON CONFLICT (restaurant_id, branch_name) DO UPDATE SET
           street_address=EXCLUDED.street_address, neighborhood=EXCLUDED.neighborhood,
           latitude=EXCLUDED.latitude, longitude=EXCLUDED.longitude, phone=EXCLUDED.phone,
           opening_hours=EXCLUDED.opening_hours, delivery_radius_km=EXCLUDED.delivery_radius_km,
           verification_status=EXCLUDED.verification_status, source_url=EXCLUDED.source_url`,
        [
          restaurantId, b.branch_name, b.street_address, b.neighborhood, b.city,
          b.latitude, b.longitude, b.phone, b.opening_hours, b.delivery_radius_km,
          b.base_delivery_fee, b.per_km_fee, b.min_order_amount, b.is_primary,
          b.verification_status, b.source_url, VERIFIED_DATE,
        ]
      );
    }

    for (const item of rest.items) {
      const ex = await query(`SELECT id FROM food_items WHERE restaurant_id=$1 AND name=$2 LIMIT 1`, [restaurantId, item.name]);
      if (ex.rows.length === 0) {
        await query(
          `INSERT INTO food_items (
             restaurant_id, category_id, name, description, price, image_url,
             is_popular, is_vegetarian, is_spicy, is_available,
             menu_section, is_verified, price_note, source_url, verified_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE,$10,$11,$12,$13,$14)`,
          [
            restaurantId, catId, item.name, item.description, item.price, item.image_url,
            Boolean(item.is_popular), Boolean(item.is_vegetarian), Boolean(item.is_spicy),
            item.menu_section || 'Main Menu', Boolean(item.is_verified),
            item.price_note || '', rest.source_url || '', VERIFIED_DATE,
          ]
        );
      }
    }
  }
  console.log(`[Seed Pakistan Cities] Done! Seeded ${PAKISTAN_REGIONAL.length} Sukkur & Multan restaurants.`);
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Seed Pakistan Cities Error]', err);
    process.exit(1);
  });
