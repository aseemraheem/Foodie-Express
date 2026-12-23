const { query } = require('../config/db');
const env = require('../config/env');
const { hashPassword } = require('../utils/password');

// Uses verified local images in web/public/images/ plus high-res Unsplash fallback URLs
const CATEGORIES = [
  { name: 'Burgers', slug: 'burgers', icon: 'beef', image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80', sort_order: 1 },
  { name: 'Pizza', slug: 'pizza', icon: 'pizza', image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80', sort_order: 2 },
  { name: 'Biryani', slug: 'biryani', icon: 'flame', image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80', sort_order: 3 },
  { name: 'BBQ & Grill', slug: 'bbq-grill', icon: 'flame', image_url: '/images/rest-bbq.jpg', sort_order: 4 },
  { name: 'Sushi', slug: 'sushi', icon: 'fish', image_url: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80', sort_order: 5 },
  { name: 'Asian Wok', slug: 'asian-wok', icon: 'soup', image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80', sort_order: 6 },
  { name: 'Tacos', slug: 'tacos', icon: 'utensils', image_url: '/images/rest-mexican.jpg', sort_order: 7 },
  { name: 'Healthy', slug: 'healthy', icon: 'salad', image_url: '/images/rest-healthy.jpg', sort_order: 8 },
  { name: 'Desserts', slug: 'desserts', icon: 'cake-slice', image_url: '/images/rest-desserts.jpg', sort_order: 9 },
  { name: 'Cafe', slug: 'cafe', icon: 'coffee', image_url: '/images/rest-cafe.jpg', sort_order: 10 },
];

const RESTAURANTS = [
  {
    name: 'Smash & Flame Burgers',
    slug: 'smash-and-flame-burgers',
    category_slug: 'burgers',
    cuisine_type: 'American · Gourmet Burgers',
    description: 'Crispy-edged dry-aged beef smash burgers, loaded truffle fries, and hand-spun shakes grilled to order.',
    image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1400&q=80',
    rating: 4.8, review_count: 642, delivery_time_min: 20, delivery_time_max: 30, delivery_fee: 120, min_order_amount: 450,
    address: 'Block K, MM Alam Road', phone: '+92-300-1110101', is_featured: true,
    items: [
      { name: 'Double Smash Signature', description: 'Two seared beef patties, aged cheddar, caramelized onions, house pickles, smoky pink sauce on toasted brioche.', price: 890, original_price: 1050, is_popular: true, image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80' },
      { name: 'Nashville Hot Chicken Burger', description: 'Crispy buttermilk fried chicken glazed in chili oil, cool slaw, jalapeno ranch, buttered bun.', price: 780, is_popular: true, is_spicy: true, image_url: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=700&q=80' },
      { name: 'Truffle Mushroom Swiss', description: 'Juicy beef patty topped with roasted cremini mushrooms, melted Swiss, roasted garlic aioli.', price: 960, image_url: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=700&q=80' },
      { name: 'Loaded Cheese Fries', description: 'Double-fried skin-on potatoes drenched in cheddar sauce, crispy jalapenos, and beef bacon bits.', price: 520, is_popular: true, image_url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=80' },
      { name: 'Classic Crispy Onion Rings', description: 'Beer-battered thick-cut sweet onions served with smoky chipotle dip.', price: 390, is_vegetarian: true, image_url: 'https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Napoli Fire Wood Pizza',
    slug: 'napoli-fire-wood-pizza',
    category_slug: 'pizza',
    cuisine_type: 'Italian · Wood-Fired Pizza',
    description: '48-hour fermented sourdough crusts blistered at 485°C with San Marzano tomatoes and buffalo mozzarella.',
    image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1400&q=80',
    rating: 4.9, review_count: 891, delivery_time_min: 25, delivery_time_max: 40, delivery_fee: 150, min_order_amount: 600,
    address: '14 Liberty Market Plaza', phone: '+92-300-1110102', is_featured: true,
    items: [
      { name: 'Margherita Bufala', description: 'San Marzano tomato base, fresh buffalo mozzarella, sweet basil leaves, extra virgin olive oil.', price: 1190, is_popular: true, is_vegetarian: true, image_url: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=700&q=80' },
      { name: 'Diavola Spicy Pepperoni', description: 'Double beef pepperoni, hot honey drizzle, chili flakes, smoked mozzarella, oregano.', price: 1490, original_price: 1690, is_popular: true, is_spicy: true, image_url: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=700&q=80' },
      { name: 'Smoked Chicken Alfredo Pie', description: 'Creamy roasted garlic white sauce, charcoal-grilled chicken, spinach, parmesan.', price: 1390, image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=700&q=80' },
      { name: 'Garlic Knots with Marinara', description: 'Six warm sourdough knots brushed in herb garlic butter with tangy marinara dip.', price: 490, is_vegetarian: true, image_url: 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Royal Spice Biryani House',
    slug: 'royal-spice-biryani-house',
    category_slug: 'biryani',
    cuisine_type: 'Desi · Dum Biryani & Karahi',
    description: 'Slow-cooked clay-pot dum biryani layered with aged basmati rice, saffron, tender spiced meats, and crispy shallots.',
    image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1400&q=80',
    rating: 4.8, review_count: 1204, delivery_time_min: 25, delivery_time_max: 35, delivery_fee: 99, min_order_amount: 400,
    address: 'Gulberg III Main Avenue', phone: '+92-300-1110103', is_featured: true,
    items: [
      { name: 'Shahi Chicken Dum Biryani', description: 'Aromatic saffron rice, marinated chicken leg & thigh, boiled egg, fried onions, served with mint raita.', price: 590, original_price: 680, is_popular: true, is_spicy: true, image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80' },
      { name: 'Special Mutton Matka Biryani', description: 'Tender bone-in mutton slow-steamed in sealed clay pot with whole royal spices.', price: 980, is_popular: true, is_spicy: true, image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80' },
      { name: 'Paneer & Veg Zafrani Pulao', description: 'Golden paneer cubes, seasonal vegetables, cashews, and caramelized onions.', price: 540, is_vegetarian: true, image_url: 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=700&q=80' },
      { name: 'Family Biryani Feast (Serves 4)', description: 'Massive tray of chicken biryani, 4 shami kebabs, raita, kachumber salad, and 4 gulab jamuns.', price: 2150, original_price: 2590, is_popular: true, image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Charcoal & Ember BBQ',
    slug: 'charcoal-and-ember-bbq',
    category_slug: 'bbq-grill',
    cuisine_type: 'BBQ · Charcoal Grill & Naan',
    description: 'Live oak-charcoal kebabs, sizzling tikka platters, creamy malai boti, and oven-baked garlic naan.',
    image_url: '/images/rest-bbq.jpg',
    cover_image_url: '/images/rest-bbq.jpg',
    rating: 4.7, review_count: 528, delivery_time_min: 30, delivery_time_max: 45, delivery_fee: 140, min_order_amount: 550,
    address: 'DHA Phase 5 Commercial', phone: '+92-300-1110104', is_featured: true,
    items: [
      { name: 'Mixed Charcoal Grill Platter', description: 'Chicken tikka, lamb seekh kebabs, malai boti, grilled veggies, mint chutney, and two garlic naans.', price: 1850, original_price: 2100, is_popular: true, is_spicy: true, image_url: '/images/rest-bbq.jpg' },
      { name: 'Creamy Chicken Malai Boti', description: 'Melt-in-mouth boneless chicken marinated in cream, green cardamom, and charred gently.', price: 820, is_popular: true, image_url: '/images/rest-bbq.jpg' },
      { name: 'Beef Seekh Kebab (4 pcs)', description: 'Spiced minced beef skewers cooked over glowing embers with pickled red onions.', price: 690, is_spicy: true, image_url: '/images/rest-bbq.jpg' },
      { name: 'Garlic Butter Naan', description: 'Fluffy tandoor-baked flatbread brushed with roasted garlic butter and coriander.', price: 140, is_vegetarian: true, image_url: '/images/rest-bbq.jpg' },
    ],
  },
  {
    name: 'Sakura Artisan Sushi',
    slug: 'sakura-artisan-sushi',
    category_slug: 'sushi',
    cuisine_type: 'Japanese · Sushi & Sashimi',
    description: 'Daily air-flown salmon, crisp tempura rolls, and chef-crafted nigiri boxes packed chilled for peak freshness.',
    image_url: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=1400&q=80',
    rating: 4.9, review_count: 376, delivery_time_min: 30, delivery_time_max: 45, delivery_fee: 180, min_order_amount: 900,
    address: 'Sector Y, Defence Plaza', phone: '+92-300-1110105', is_featured: true,
    items: [
      { name: 'Tokyo Sunset Platter (16 pcs)', description: '4 salmon nigiri, 4 dragon rolls, 4 spicy tuna maki, 4 California rolls with wasabi and ginger.', price: 2490, original_price: 2850, is_popular: true, image_url: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=700&q=80' },
      { name: 'Crispy Dragon Roll (8 pcs)', description: 'Prawn tempura, avocado, spicy mayo, unagi glaze, toasted sesame seeds.', price: 1290, is_popular: true, image_url: 'https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=700&q=80' },
      { name: 'Avocado Cucumber Maki (8 pcs)', description: 'Fresh Haas avocado and crisp cucumber rolled in seasoned nori and sushi rice.', price: 690, is_vegetarian: true, image_url: 'https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'Dragon Wok Kitchen',
    slug: 'dragon-wok-kitchen',
    category_slug: 'asian-wok',
    cuisine_type: 'Chinese · Wok & Dumplings',
    description: 'High-heat wok-tossed noodles, sticky sesame chicken, and hand-folded steamed dumplings.',
    image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1400&q=80',
    rating: 4.6, review_count: 463, delivery_time_min: 20, delivery_time_max: 35, delivery_fee: 110, min_order_amount: 500,
    address: 'Model Town Link Road', phone: '+92-300-1110106', is_featured: false,
    items: [
      { name: 'Chicken Hakka Chow Mein', description: 'Springy egg noodles tossed with charred chicken, bell peppers, cabbage, and dark soy.', price: 790, is_popular: true, image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=700&q=80' },
      { name: 'Crispy Honey Sesame Chicken', description: 'Golden battered chicken bites glazed in sticky honey garlic sauce with jasmine rice.', price: 890, original_price: 990, is_popular: true, image_url: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=700&q=80' },
      { name: 'Steamed Chicken Dumplings (8 pcs)', description: 'Juicy minced chicken & ginger momos served with fiery chili crisp dip.', price: 620, is_spicy: true, image_url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=700&q=80' },
    ],
  },
  {
    name: 'El Fuego Street Tacos',
    slug: 'el-fuego-street-tacos',
    category_slug: 'tacos',
    cuisine_type: 'Mexican · Tacos & Quesadillas',
    description: 'Fresh pressed tortillas loaded with flame-grilled carne asada, zesty guacamole, and crispy quesadillas.',
    image_url: '/images/rest-mexican.jpg',
    cover_image_url: '/images/rest-mexican.jpg',
    rating: 4.7, review_count: 298, delivery_time_min: 20, delivery_time_max: 30, delivery_fee: 130, min_order_amount: 500,
    address: 'Johar Town Food Street', phone: '+92-300-1110107', is_featured: false,
    items: [
      { name: 'Carne Asada Street Trio', description: 'Three warm corn tortillas stuffed with marinated beef, avocado crema, pickled onion, lime.', price: 950, is_popular: true, is_spicy: true, image_url: '/images/rest-mexican.jpg' },
      { name: 'Cheesy Chicken Quesadilla', description: 'Crisped flour tortilla overflowing with chipotle chicken, Monterey Jack, and pico de gallo.', price: 840, is_popular: true, image_url: '/images/rest-mexican.jpg' },
      { name: 'Loaded Guacamole & Chips', description: 'Fresh smashed avocado with cilantro, jalapeno, lime, and house-fried tortilla chips.', price: 520, is_vegetarian: true, image_url: '/images/rest-mexican.jpg' },
    ],
  },
  {
    name: 'Verde Fresh Bowls',
    slug: 'verde-fresh-bowls',
    category_slug: 'healthy',
    cuisine_type: 'Healthy · Mediterranean Bowls',
    description: 'Nutrient-packed protein bowls, creamy hummus, roasted veggies, and cold-pressed juices crafted daily.',
    image_url: '/images/rest-healthy.jpg',
    cover_image_url: '/images/rest-healthy.jpg',
    rating: 4.8, review_count: 215, delivery_time_min: 18, delivery_time_max: 28, delivery_fee: 100, min_order_amount: 450,
    address: 'Canal Bank Business Park', phone: '+92-300-1110108', is_featured: true,
    items: [
      { name: 'Mediterranean Chicken Power Bowl', description: 'Herb-grilled chicken, fluffy quinoa, sliced avocado, cherry tomatoes, cucumber, hummus, feta.', price: 990, is_popular: true, image_url: '/images/rest-healthy.jpg' },
      { name: 'Roasted Falafel Harvest Bowl', description: 'Crispy chickpea falafel, baby greens, pickled turnips, tahini lemon dressing.', price: 780, is_vegetarian: true, image_url: '/images/rest-healthy.jpg' },
      { name: 'Avocado Smash Sourdough', description: 'Toasted artisan sourdough, chili flakes, poached egg, microgreens, lemon zest.', price: 650, is_vegetarian: true, image_url: '/images/rest-healthy.jpg' },
    ],
  },
  {
    name: 'Velvet Crumbs Bakery',
    slug: 'velvet-crumbs-bakery',
    category_slug: 'desserts',
    cuisine_type: 'Desserts · Cakes & Gelato',
    description: 'Decadent molten chocolate lava cakes, creamy New York cheesecakes, and small-batch Italian gelato.',
    image_url: '/images/rest-desserts.jpg',
    cover_image_url: '/images/rest-desserts.jpg',
    rating: 4.9, review_count: 712, delivery_time_min: 20, delivery_time_max: 30, delivery_fee: 99, min_order_amount: 350,
    address: 'Cavalry Ground Boulevard', phone: '+92-300-1110109', is_featured: true,
    items: [
      { name: 'Molten Belgian Lava Cake', description: 'Warm dark chocolate cake oozing rich ganache, paired with vanilla bean gelato and fresh berries.', price: 690, original_price: 790, is_popular: true, is_vegetarian: true, image_url: '/images/rest-desserts.jpg' },
      { name: 'Strawberry Velvet Cheesecake', description: 'Silky cream cheese slice on buttery graham crust crowned with strawberry compote.', price: 640, is_popular: true, is_vegetarian: true, image_url: '/images/rest-desserts.jpg' },
      { name: 'Double Fudge Brownie Box (4 pcs)', description: 'Gooey espresso-infused brownies with crackly tops and toasted hazelnuts.', price: 890, is_vegetarian: true, image_url: '/images/rest-desserts.jpg' },
    ],
  },
  {
    name: 'Bean & Butter Roastery',
    slug: 'bean-and-butter-roastery',
    category_slug: 'cafe',
    cuisine_type: 'Cafe · Espresso & Pastries',
    description: 'Single-origin specialty espresso, velvety iced caramel lattes, and flaky French butter croissants.',
    image_url: '/images/rest-cafe.jpg',
    cover_image_url: '/images/rest-cafe.jpg',
    rating: 4.8, review_count: 389, delivery_time_min: 15, delivery_time_max: 25, delivery_fee: 80, min_order_amount: 300,
    address: 'Mini Market Corner, Gulberg', phone: '+92-300-1110110', is_featured: false,
    items: [
      { name: 'Iced Caramel Macchiato', description: 'Double espresso poured over cold milk, vanilla syrup, and salted caramel drizzle.', price: 520, is_popular: true, is_vegetarian: true, image_url: '/images/rest-cafe.jpg' },
      { name: 'Signature Velvet Cappuccino', description: 'Rich espresso balanced with silky micro-foam and cocoa dusting.', price: 440, is_vegetarian: true, image_url: '/images/rest-cafe.jpg' },
      { name: 'Warm Butter Croissant', description: '27-layer laminated French pastry baked golden and crisp every morning.', price: 360, is_popular: true, is_vegetarian: true, image_url: '/images/rest-cafe.jpg' },
    ],
  },
];

async function seed() {
  console.log('[Seed] Seeding FOODIE EXPRESS database...');

  // 1. Admin & Demo Customer
  const adminEmail = env.ADMIN_SEED_EMAIL.toLowerCase();
  const adminPassword = env.ADMIN_SEED_PASSWORD;
  if (!adminPassword) {
    throw new Error('ADMIN_SEED_PASSWORD must be set in backend/.env before running seed.');
  }
  const adminHash = hashPassword(adminPassword);

  const adminRes = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, 'admin')
     ON CONFLICT (email) DO UPDATE SET role = 'admin', full_name = EXCLUDED.full_name
     RETURNING id`,
    ['Foodie Express Admin', adminEmail, '+92-300-0000001', adminHash]
  );
  const adminId = adminRes.rows[0].id;

  const customerHash = hashPassword('Customer@123!');
  const customerRes = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, 'customer')
     ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
     RETURNING id`,
    ['Ayesha Khan', 'ayesha@demo.foodieexpress.app', '+92-300-5551234', customerHash]
  );
  const customerId = customerRes.rows[0].id;

  // Ensure demo customer has a default address
  const existingAddr = await query(`SELECT id FROM addresses WHERE user_id = $1 LIMIT 1`, [customerId]);
  let demoAddressId;
  if (existingAddr.rows.length === 0) {
    const addrRes = await query(
      `INSERT INTO addresses (user_id, label, street_address, apartment, city, postal_code, delivery_instructions, is_default)
       VALUES ($1, 'Home', 'House 42-B, Street 7, Gulberg III', 'Floor 2', 'Lahore', '54660', 'Ring the brass bell twice', TRUE)
       RETURNING id`,
      [customerId]
    );
    demoAddressId = addrRes.rows[0].id;
  } else {
    demoAddressId = existingAddr.rows[0].id;
  }

  // 2. Categories
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const res = await query(
      `INSERT INTO categories (name, slug, icon, image_url, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (slug) DO UPDATE SET
         name = EXCLUDED.name,
         icon = EXCLUDED.icon,
         image_url = EXCLUDED.image_url,
         sort_order = EXCLUDED.sort_order
       RETURNING id`,
      [cat.name, cat.slug, cat.icon, cat.image_url, cat.sort_order]
    );
    categoryMap.set(cat.slug, res.rows[0].id);
  }

  // 3. Restaurants & Menu Items
  const seededRestaurants = [];
  for (const rest of RESTAURANTS) {
    const catId = categoryMap.get(rest.category_slug) || null;
    const res = await query(
      `INSERT INTO restaurants (
         category_id, name, slug, description, cuisine_type, image_url, cover_image_url,
         rating, review_count, delivery_time_min, delivery_time_max, delivery_fee,
         min_order_amount, address, phone, is_featured, is_open
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,TRUE)
       ON CONFLICT (slug) DO UPDATE SET
         category_id = EXCLUDED.category_id,
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         cuisine_type = EXCLUDED.cuisine_type,
         image_url = EXCLUDED.image_url,
         cover_image_url = EXCLUDED.cover_image_url,
         rating = EXCLUDED.rating,
         delivery_fee = EXCLUDED.delivery_fee,
         is_featured = EXCLUDED.is_featured
       RETURNING id, name, delivery_fee`,
      [
        catId, rest.name, rest.slug, rest.description, rest.cuisine_type,
        rest.image_url, rest.cover_image_url, rest.rating, rest.review_count,
        rest.delivery_time_min, rest.delivery_time_max, rest.delivery_fee,
        rest.min_order_amount, rest.address, rest.phone, rest.is_featured,
      ]
    );
    const restaurantRow = res.rows[0];
    seededRestaurants.push(restaurantRow);

    for (const item of rest.items) {
      const existingItem = await query(
        `SELECT id FROM food_items WHERE restaurant_id = $1 AND name = $2 LIMIT 1`,
        [restaurantRow.id, item.name]
      );
      if (existingItem.rows.length === 0) {
        await query(
          `INSERT INTO food_items (
             restaurant_id, category_id, name, description, price, original_price,
             image_url, is_popular, is_vegetarian, is_spicy, is_available
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,TRUE)`,
          [
            restaurantRow.id,
            catId,
            item.name,
            item.description,
            item.price,
            item.original_price || null,
            item.image_url,
            Boolean(item.is_popular),
            Boolean(item.is_vegetarian),
            Boolean(item.is_spicy),
          ]
        );
      }
    }
  }

  // 4. Sample orders (only if orders table is empty so seed is idempotent)
  const orderCount = await query(`SELECT COUNT(*)::int AS cnt FROM orders`);
  if (orderCount.rows[0].cnt === 0 && seededRestaurants.length >= 3) {
    const sampleSpecs = [
      { restIdx: 0, status: 'Delivered', orderNumber: 'FE-261220-DEMO1', subtotal: 2190, fee: 120, daysAgo: 3 },
      { restIdx: 1, status: 'Out for Delivery', orderNumber: 'FE-261223-DEMO2', subtotal: 1490, fee: 150, daysAgo: 0 },
      { restIdx: 2, status: 'Preparing', orderNumber: 'FE-261223-DEMO3', subtotal: 1180, fee: 99, daysAgo: 0 },
    ];
    for (const s of sampleSpecs) {
      const r = seededRestaurants[s.restIdx];
      const serviceFee = Math.round(Math.min(s.subtotal * 0.05, 120));
      const total = s.subtotal + s.fee + serviceFee;
      const createdAt = new Date(Date.now() - s.daysAgo * 86400000).toISOString();
      const ord = await query(
        `INSERT INTO orders (
           order_number, user_id, restaurant_id, address_id, delivery_address_snapshot,
           status, subtotal, delivery_fee, service_fee, discount_amount, total_amount,
           customer_notes, created_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,$10,$11,$12)
         RETURNING id`,
        [
          s.orderNumber, customerId, r.id, demoAddressId,
          JSON.stringify({
            label: 'Home', street_address: 'House 42-B, Street 7, Gulberg III',
            apartment: 'Floor 2', city: 'Lahore', postal_code: '54660',
            delivery_instructions: 'Ring the brass bell twice',
          }),
          s.status, s.subtotal, s.fee, serviceFee, total,
          'Please include extra napkins and ketchup.', createdAt,
        ]
      );
      const oid = ord.rows[0].id;
      const restItems = await query(`SELECT id, name, image_url, price::float AS price FROM food_items WHERE restaurant_id = $1 LIMIT 2`, [r.id]);
      let realSubtotal = 0;
      for (const fi of restItems.rows) {
        realSubtotal += Number(fi.price);
        await query(
          `INSERT INTO order_items (order_id, food_item_id, item_name_snapshot, item_image_snapshot, unit_price, quantity, line_total)
           VALUES ($1,$2,$3,$4,$5,1,$5)`,
          [oid, fi.id, fi.name, fi.image_url, fi.price]
        );
      }
      const realServiceFee = Math.round(Math.min(realSubtotal * 0.05, 120));
      const realTotal = realSubtotal + s.fee + realServiceFee;
      await query(`UPDATE orders SET subtotal=$1, service_fee=$2, total_amount=$3 WHERE id=$4`, [realSubtotal, realServiceFee, realTotal, oid]);
      await query(
        `INSERT INTO payments (order_id, user_id, method, status, amount, transaction_ref, paid_at)
         VALUES ($1,$2,'COD',$3,$4,$5,$6)`,
        [oid, customerId, s.status === 'Delivered' ? 'Paid' : 'Pending', realTotal, `COD-${s.orderNumber}`, s.status === 'Delivered' ? createdAt : null]
      );
      const flow = ['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered'];
      const stopIdx = flow.indexOf(s.status);
      for (let i = 0; i <= stopIdx; i++) {
        await query(
          `INSERT INTO order_status_history (order_id, status, note, changed_by)
           VALUES ($1,$2,$3,$4)`,
          [oid, flow[i], `Order ${flow[i].toLowerCase()}`, adminId]
        );
      }
    }
  }

  console.log(`[Seed] Completed! Categories: ${CATEGORIES.length}, Restaurants: ${RESTAURANTS.length}`);
  console.log(`[Seed] Admin email: ${adminEmail}`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Seed Error]', err);
    process.exit(1);
  });
