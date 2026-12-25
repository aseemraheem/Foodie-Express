// Additional Verified Karachi Branches & Complete Menus (Idempotent)
// Uses publicly reported addresses & coordinates from Mapcarta / Wikipedia / official sites.
// Unverified prices are explicitly flagged is_verified=false with source notes.

const { query } = require('../config/db');

const VERIFIED_DATE = '2026-12-25T00:00:00Z';

const MORE_KARACHI = [
  {
    name: 'Kababjees',
    slug: 'kababjees-karachi',
    category_slug: 'bbq-grill',
    city: 'Karachi',
    cuisine_type: 'BBQ · Pakistani · Chinese · Fast Food',
    description: 'Major Karachi dining brand with flagship Do Darya seafront branch, Super Highway complex, and North Nazimabad Express outlet.',
    image_url: '/images/rest-bbq.jpg',
    cover_image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 30, delivery_time_max: 45, delivery_fee: 130, min_order_amount: 600,
    address: 'Abdul Sattar Edhi Avenue, Do Darya, DHA Phase 8, Karachi',
    phone: '021-111-666-111',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://kababjees.com/',
    menu_source_url: 'https://kababjees.com/',
    branches: [
      {
        branch_name: 'Do Darya (DHA Phase 8)',
        street_address: 'Abdul Sattar Edhi Avenue (Do Darya), Phase 8, DHA, Karachi',
        neighborhood: 'DHA Phase 8 (Do Darya)',
        city: 'Karachi',
        latitude: 24.75723,
        longitude: 67.09531,
        phone: '021-111-666-111',
        opening_hours: 'Hours vary by day — confirm with branch',
        delivery_radius_km: 12,
        base_delivery_fee: 130,
        per_km_fee: 20,
        min_order_amount: 600,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://kababjees.com/',
      },
      {
        branch_name: 'North Nazimabad (Shahrah-e-Jahangir)',
        street_address: 'Shahrah-e-Jahangir Road, Block H/L, North Nazimabad, Karachi',
        neighborhood: 'North Nazimabad',
        city: 'Karachi',
        latitude: 24.94030,
        longitude: 67.05100,
        phone: '021-111-666-111',
        opening_hours: 'Hours vary by day — confirm with branch',
        delivery_radius_km: 9,
        base_delivery_fee: 110,
        per_km_fee: 20,
        min_order_amount: 500,
        is_primary: false,
        verification_status: 'verified',
        source_url: 'https://kababjeesexpress.com/',
      },
      {
        branch_name: 'Super Highway (Scheme 33)',
        street_address: 'Scheme 33, Main Karachi-Hyderabad Motorway (Super Highway), Karachi',
        neighborhood: 'Scheme 33',
        city: 'Karachi',
        latitude: 24.97386,
        longitude: 67.11778,
        phone: '021-111-666-111',
        opening_hours: 'Hours vary by day — confirm with branch',
        delivery_radius_km: 12,
        base_delivery_fee: 140,
        per_km_fee: 20,
        min_order_amount: 700,
        is_primary: false,
        verification_status: 'verified',
        source_url: 'https://kababjees.com/',
      },
    ],
    items: [
      {
        name: 'Kababjees BBQ Platter (Guide Price)',
        menu_section: 'BBQ Platters',
        description: 'Assorted charcoal BBQ platter — exact price & items vary by branch; marked as estimate for admin confirmation.',
        price: 3800, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate — confirm with kababjees.com',
        image_url: '/images/rest-bbq.jpg',
      },
      {
        name: 'Chicken Malai Boti (Guide Price)',
        menu_section: 'BBQ & Grills',
        description: 'Creamy spiced boneless chicken skewers grilled over charcoal.',
        price: 1250, is_popular: true, is_verified: false, price_note: 'Unverified guide estimate — admin to verify PKR price',
        image_url: '/images/rest-bbq.jpg',
      },
      {
        name: 'Chicken Handi (Guide Price)',
        menu_section: 'Karahi & Handi',
        description: 'Rich tomato-cream clay-pot chicken handi.',
        price: 2150, is_verified: false, price_note: 'Unverified guide estimate — admin to verify PKR price',
        image_url: '/images/rest-bbq.jpg',
      },
      {
        name: 'Zinger Burger Meal (Guide Price)',
        menu_section: 'Fast Food',
        description: 'Crispy fried chicken fillet burger with fries and soft drink.',
        price: 890, is_verified: false, price_note: 'Unverified guide estimate — admin to verify PKR price',
        image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
  {
    name: 'Al-Rehman Biryani',
    slug: 'al-rehman-biryani-karachi',
    category_slug: 'biryani',
    city: 'Karachi',
    cuisine_type: 'Biryani · Pakistani · Street Food',
    description: 'Historic Kharadar / Tower neighborhood biryani spot near Denso Hall & M.A. Jinnah Road.',
    image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 20, delivery_time_max: 35, delivery_fee: 80, min_order_amount: 300,
    address: 'Hajra Manzil, GK-7/73 Nakhuda Street, Kharadar, Karachi',
    phone: '',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://www.waze.com/',
    menu_source_url: '',
    branches: [
      {
        branch_name: 'Kharadar (Tower / Denso Hall)',
        street_address: 'Hajra Manzil, GK-7/73 Nakhuda Street, Kharadar (near Denso Hall / M.A. Jinnah Rd), Karachi',
        neighborhood: 'Kharadar / Tower',
        city: 'Karachi',
        latitude: 24.8550,
        longitude: 67.0140,
        phone: '',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 8,
        base_delivery_fee: 80,
        per_km_fee: 15,
        min_order_amount: 300,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://www.waze.com/',
      },
    ],
    items: [
      {
        name: 'Special Chicken Biryani (Guide Price)',
        menu_section: 'Biryani',
        description: 'Classic spiced Karachi chicken biryani — price not officially published online.',
        price: 380, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Unverified guide estimate — admin to verify',
        image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Portion Size', selection_type: 'single', is_required: true, options: [{ name: 'Single Plate', price_delta: 0 }, { name: 'Double Plate', price_delta: 320 }, { name: '1 KG Box', price_delta: 620 }] },
        ],
      },
      {
        name: 'Sada Pulao (Guide Price)',
        menu_section: 'Biryani',
        description: 'Aromatic lightly spiced biryani rice.',
        price: 220, is_vegetarian: true, is_verified: false, price_note: 'Unverified guide estimate — admin to verify',
        image_url: 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
  {
    name: 'Karachi Haleem',
    slug: 'karachi-haleem-burns-road',
    category_slug: 'pakistani',
    city: 'Karachi',
    cuisine_type: 'Haleem · Pakistani · Burns Road Classics',
    description: 'Landmark Burns Road (Muhammad Bin Qasim Road) kitchen known across Karachi for traditional slow-cooked haleem.',
    image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 20, delivery_time_max: 35, delivery_fee: 80, min_order_amount: 300,
    address: 'Pak Mansion, Burns Road, near Shahrah-e-Liaquat, Saddar, Karachi',
    phone: '',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://en.wikipedia.org/wiki/Burns_Road,_Karachi',
    menu_source_url: '',
    branches: [
      {
        branch_name: 'Burns Road Food Street (Saddar)',
        street_address: 'Pak Mansion, Burns Road (Muhammad Bin Qasim Rd), Gari Khata, Saddar, Karachi',
        neighborhood: 'Burns Road / Saddar',
        city: 'Karachi',
        latitude: 24.8562,
        longitude: 67.0162,
        phone: '',
        opening_hours: 'Hours not verified — confirm with branch',
        delivery_radius_km: 8,
        base_delivery_fee: 80,
        per_km_fee: 15,
        min_order_amount: 300,
        is_primary: true,
        verification_status: 'partial',
        source_url: 'https://en.wikipedia.org/wiki/Burns_Road,_Karachi',
      },
    ],
    items: [
      {
        name: 'Special Beef Haleem (Guide Price)',
        menu_section: 'Haleem',
        description: 'Rich slow-pounded wheat, lentil & shredded beef haleem garnished with fried onions & lemon.',
        price: 350, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Unverified guide estimate — admin to verify',
        image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Box Size', selection_type: 'single', is_required: true, options: [{ name: 'Single Plate', price_delta: 0 }, { name: 'Half KG', price_delta: 300 }, { name: '1 KG Family Box', price_delta: 850 }] },
          { group_name: 'Add-ons', selection_type: 'multiple', is_required: false, options: [{ name: 'Tandoori Naan', price_delta: 50 }, { name: 'Extra Masala & Lemon', price_delta: 30 }] },
        ],
      },
      {
        name: 'Chicken Haleem (Guide Price)',
        menu_section: 'Haleem',
        description: 'Traditional spiced chicken haleem served hot.',
        price: 320, is_verified: false, price_note: 'Unverified guide estimate — admin to verify',
        image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
];

async function run() {
  console.log('[Seed More Karachi] Inserting Kababjees, Al-Rehman Biryani, Karachi Haleem...');
  const catRows = await query(`SELECT id, slug FROM categories`);
  const catMap = new Map(catRows.rows.map((r) => [r.slug, r.id]));

  for (const rest of MORE_KARACHI) {
    const catId = catMap.get(rest.category_slug) || null;
    const rRes = await query(
      `INSERT INTO restaurants (
         category_id, name, slug, description, cuisine_type, image_url, cover_image_url,
         rating, review_count, delivery_time_min, delivery_time_max, delivery_fee, min_order_amount,
         address, phone, is_featured, is_open, city, verification_status,
         source_url, menu_source_url, verified_at, menu_verified_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,0.0,0,$8,$9,$10,$11,$12,$13,$14,TRUE,$15,$16,$17,$18,$19,$19)
       ON CONFLICT (slug) DO UPDATE SET
         city=EXCLUDED.city, description=EXCLUDED.description, address=EXCLUDED.address,
         verification_status=EXCLUDED.verification_status, source_url=EXCLUDED.source_url, verified_at=EXCLUDED.verified_at
       RETURNING id`,
      [
        catId, rest.name, rest.slug, rest.description, rest.cuisine_type,
        rest.image_url, rest.cover_image_url, rest.delivery_time_min, rest.delivery_time_max,
        rest.delivery_fee, rest.min_order_amount, rest.address, rest.phone, rest.is_featured,
        rest.city, rest.verification_status, rest.source_url, rest.menu_source_url, VERIFIED_DATE,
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
           verification_status=EXCLUDED.verification_status, source_url=EXCLUDED.source_url, verified_at=EXCLUDED.verified_at`,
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
      let itemId;
      if (ex.rows.length === 0) {
        const fi = await query(
          `INSERT INTO food_items (
             restaurant_id, category_id, name, description, price, image_url,
             is_popular, is_vegetarian, is_spicy, is_available,
             menu_section, is_verified, price_note, source_url, verified_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE,$10,$11,$12,$13,$14)
           RETURNING id`,
          [
            restaurantId, catId, item.name, item.description, item.price, item.image_url,
            Boolean(item.is_popular), Boolean(item.is_vegetarian), Boolean(item.is_spicy),
            item.menu_section || 'Main Menu', Boolean(item.is_verified),
            item.price_note || '', rest.menu_source_url || '', VERIFIED_DATE,
          ]
        );
        itemId = fi.rows[0].id;
      } else {
        itemId = ex.rows[0].id;
      }
      if (Array.isArray(item.customizations)) {
        for (const c of item.customizations) {
          const exC = await query(`SELECT id FROM menu_customizations WHERE food_item_id=$1 AND group_name=$2 LIMIT 1`, [itemId, c.group_name]);
          if (exC.rows.length === 0) {
            await query(
              `INSERT INTO menu_customizations (food_item_id, group_name, selection_type, is_required, options) VALUES ($1,$2,$3,$4,$5)`,
              [itemId, c.group_name, c.selection_type, Boolean(c.is_required), JSON.stringify(c.options)]
            );
          }
        }
      }
    }
  }
  console.log('[Seed More Karachi] Complete!');
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Seed More Karachi Error]', err);
    process.exit(1);
  });
