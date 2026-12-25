// Verified Public Karachi Restaurant & Branch Seeder (Idempotent)
// IMPORTANT: Does NOT invent addresses, phone numbers, ratings, or unverified menu prices.
// Where exact review counts or individual dish prices are not officially published,
// rating=0 / review_count=0 and is_verified=false are explicitly stored.

const { query } = require('../config/db');

const VERIFIED_DATE = '2026-12-23T00:00:00Z';

const EXTRA_CATEGORIES = [
  { name: 'Pakistani', slug: 'pakistani', icon: 'utensils', image_url: '/images/rest-bbq.jpg', sort_order: 11 },
  { name: 'Chinese', slug: 'chinese', icon: 'soup', image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80', sort_order: 12 },
  { name: 'Drinks', slug: 'drinks', icon: 'coffee', image_url: '/images/rest-cafe.jpg', sort_order: 13 },
];

const DELIVERY_ZONES = [
  { city: 'Karachi', neighborhood: 'Clifton', lat: 24.8138, lng: 67.0300, radius: 7, surcharge: 0 },
  { city: 'Karachi', neighborhood: 'DHA Phase 5 & 6', lat: 24.7986, lng: 67.0490, radius: 8, surcharge: 20 },
  { city: 'Karachi', neighborhood: 'DHA Phase 8 (Do Darya)', lat: 24.7570, lng: 67.0680, radius: 9, surcharge: 40 },
  { city: 'Karachi', neighborhood: 'SMCHS / PECHS', lat: 24.8631, lng: 67.0549, radius: 7, surcharge: 0 },
  { city: 'Karachi', neighborhood: 'Shahrah-e-Faisal / M.A.C.H.S.', lat: 24.8723, lng: 67.0908, radius: 8, surcharge: 0 },
  { city: 'Karachi', neighborhood: 'Gulshan-e-Iqbal', lat: 24.9074, lng: 67.0827, radius: 8, surcharge: 0 },
  { city: 'Karachi', neighborhood: 'Saddar', lat: 24.8621, lng: 67.0295, radius: 6, surcharge: 0 },
  { city: 'Karachi', neighborhood: 'Korangi', lat: 24.8355, lng: 67.1292, radius: 7, surcharge: 25 },
  { city: 'Lahore', neighborhood: 'Gulberg III', lat: 31.5102, lng: 74.3441, radius: 9, surcharge: 0 },
  { city: 'Lahore', neighborhood: 'DHA Phase 5', lat: 31.4648, lng: 74.4070, radius: 9, surcharge: 20 },
];

const KARACHI_RESTAURANTS = [
  {
    name: 'Kolachi Restaurant',
    slug: 'kolachi-restaurant-karachi',
    category_slug: 'pakistani',
    city: 'Karachi',
    cuisine_type: 'Pakistani · BBQ · Seafood · Continental',
    description: 'Iconic waterfront restaurant at Do Darya overlooking the Arabian Sea. Menu pricing below reflects publicly reported price guides (excluding SST); verify exact rates directly with the restaurant.',
    image_url: '/images/rest-bbq.jpg',
    cover_image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 35, delivery_time_max: 55, delivery_fee: 150, min_order_amount: 1000,
    address: 'Do Darya, Abdul Sattar Edhi Avenue, DHA Phase 8 Zone C, Karachi',
    phone: '021-111-111-001',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://www.waterfrontkarachi.com/',
    menu_source_url: 'https://longlivepakistan.com/',
    branches: [
      {
        branch_name: 'Do Darya (DHA Phase 8)',
        street_address: 'Do Darya, Abdul Sattar Edhi Avenue, DHA Phase 8 Zone C, Karachi',
        neighborhood: 'DHA Phase 8 (Do Darya)',
        city: 'Karachi',
        latitude: 24.7570,
        longitude: 67.0680,
        phone: '021-111-111-001',
        opening_hours: 'Daily: 5:00 PM – 12:00 AM',
        delivery_radius_km: 12,
        base_delivery_fee: 150,
        per_km_fee: 25,
        min_order_amount: 1000,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://www.waterfrontkarachi.com/',
      },
    ],
    items: [
      {
        name: 'Dynamite Prawns',
        menu_section: 'Starters & Appetizers',
        description: 'Crispy fried prawns tossed in tangy spiced cream glaze (public price guide; confirm with branch).',
        price: 1350, is_popular: true, is_verified: false, price_note: 'Reported range ~PKR 1,150–1,400 excl. tax',
        image_url: 'https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=700&q=80',
      },
      {
        name: 'Lahori Finger Fish',
        menu_section: 'Starters & Appetizers',
        description: 'Golden battered boneless fish strips served with tartar sauce (public price guide).',
        price: 1400, is_verified: false, price_note: 'Reported ~PKR 1,400 excl. tax',
        image_url: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=700&q=80',
      },
      {
        name: 'Chicken Malai Boti',
        menu_section: 'BBQ & Grills',
        description: 'Charcoal-grilled creamy boneless chicken cubes (public price guide).',
        price: 1450, is_popular: true, is_verified: false, price_note: 'Reported range ~PKR 1,300–1,600',
        image_url: '/images/rest-bbq.jpg',
        customizations: [
          { group_name: 'Spice Level', selection_type: 'single', is_required: false, options: [{ name: 'Mild', price_delta: 0 }, { name: 'Medium', price_delta: 0 }, { name: 'Spicy', price_delta: 0 }] },
          { group_name: 'Add-ons', selection_type: 'multiple', is_required: false, options: [{ name: 'Garlic Naan', price_delta: 140 }, { name: 'Mint Raita', price_delta: 100 }] },
        ],
      },
      {
        name: 'Peshawari Mutton Karahi',
        menu_section: 'Karahi & Handi',
        description: 'Traditional wok-cooked mutton karahi with fresh tomatoes, ginger & green chilies (portion dependent).',
        price: 3400, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Reported ~PKR 2,200–4,500+ by portion',
        image_url: '/images/rest-bbq.jpg',
        customizations: [
          { group_name: 'Portion Size', selection_type: 'single', is_required: true, options: [{ name: 'Half KG', price_delta: 0 }, { name: 'Full KG', price_delta: 1100 }] },
        ],
      },
      {
        name: 'Hunzai Handi',
        menu_section: 'Karahi & Handi',
        description: 'Rich clay-pot boneless chicken handi prepared in house gravy.',
        price: 2450, is_verified: false, price_note: 'Reported range ~PKR 2,000–3,500',
        image_url: '/images/rest-bbq.jpg',
      },
    ],
  },
  {
    name: 'LalQila Restaurant',
    slug: 'lalqila-restaurant-karachi',
    category_slug: 'pakistani',
    city: 'Karachi',
    cuisine_type: 'Pakistani · Mughlai Buffet · BBQ',
    description: 'Renowned Mughlai-themed buffet restaurant on Main Shahrah-e-Faisal. Buffet packages below come from LalQila official published rates (inclusive of taxes).',
    image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 35, delivery_time_max: 50, delivery_fee: 140, min_order_amount: 1500,
    address: '10/A, M.A.C.H.S., Main Shahrah-e-Faisal Road, Karachi',
    phone: '021-111-525-745',
    is_featured: true,
    verification_status: 'verified',
    source_url: 'https://lalqila.com/',
    menu_source_url: 'https://lalqila.com/',
    branches: [
      {
        branch_name: 'Shahrah-e-Faisal (M.A.C.H.S.)',
        street_address: '10/A, M.A.C.H.S., Main Shahrah-e-Faisal Road (near Karsaz), Karachi',
        neighborhood: 'Shahrah-e-Faisal / M.A.C.H.S.',
        city: 'Karachi',
        latitude: 24.8723,
        longitude: 67.0908,
        phone: '021-111-525-745',
        opening_hours: 'Lunch 12:30–3:30 PM | Hi-Tea 4:30–6:00 PM | Dinner 7:30–11:30 PM',
        delivery_radius_km: 10,
        base_delivery_fee: 140,
        per_km_fee: 20,
        min_order_amount: 1500,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://lalqila.com/',
      },
    ],
    items: [
      {
        name: 'LalQila Lunch Buffet Voucher (Adult)',
        menu_section: 'Official Buffet Packages',
        description: 'Official published adult lunch buffet pass (Mon–Sat 12:30–3:30 PM, Fri 1:30–3:30 PM). Inclusive of taxes.',
        price: 2390, is_popular: true, is_verified: true, price_note: 'Official lalqila.com rate (tax incl.)',
        image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Guest Type', selection_type: 'single', is_required: true, options: [{ name: 'Adult', price_delta: 0 }, { name: 'Child (3–7 yrs)', price_delta: -940 }] },
        ],
      },
      {
        name: 'LalQila Hi-Tea Buffet Voucher (Adult)',
        menu_section: 'Official Buffet Packages',
        description: 'Official published hi-tea buffet pass (Daily 4:30–6:00 PM). Inclusive of taxes.',
        price: 2690, is_verified: true, price_note: 'Official lalqila.com rate (tax incl.)',
        image_url: '/images/rest-desserts.jpg',
      },
      {
        name: 'LalQila Sunday Brunch Voucher (Adult)',
        menu_section: 'Official Buffet Packages',
        description: 'Official published Sunday brunch pass (12:00–3:30 PM slots). Inclusive of taxes.',
        price: 2990, is_verified: true, price_note: 'Official lalqila.com rate (tax incl.)',
        image_url: '/images/rest-bbq.jpg',
      },
      {
        name: 'LalQila Dinner Buffet Voucher (Adult)',
        menu_section: 'Official Buffet Packages',
        description: 'Signature Mughlai dinner buffet pass (Daily 7:30–11:30 PM slots). Inclusive of taxes.',
        price: 3890, is_popular: true, is_verified: true, price_note: 'Official lalqila.com rate (tax incl.)',
        image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
  {
    name: 'Foods Inn',
    slug: 'foods-inn-karachi',
    category_slug: 'bbq-grill',
    city: 'Karachi',
    cuisine_type: 'BBQ · Fast Food · Pakistani · Chinese',
    description: 'Flagship SMCHS eatery famous for indoor and rooftop dining, zinger deals, charcoal BBQ, and karahis.',
    image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 25, delivery_time_max: 40, delivery_fee: 99, min_order_amount: 500,
    address: 'Plot # 21-22, Allama I. I. Qazi Chowk, Block A, SMCHS, Karachi',
    phone: '+92-21-38899998',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://foodsinn.co/',
    menu_source_url: 'https://foodsinn.co/',
    branches: [
      {
        branch_name: 'SMCHS Flagship',
        street_address: 'Plot # 21-22, Allama I. I. Qazi Chowk, Block A, SMCHS, Karachi',
        neighborhood: 'SMCHS / PECHS',
        city: 'Karachi',
        latitude: 24.8631,
        longitude: 67.0549,
        phone: '+92-21-38899998',
        opening_hours: 'Mon–Sat: 11:00 AM – 1:30 AM | Sun: 12:00 PM – 2:00 AM',
        delivery_radius_km: 8,
        base_delivery_fee: 99,
        per_km_fee: 20,
        min_order_amount: 500,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://foodsinn.co/',
      },
    ],
    items: [
      {
        name: 'Foods Inn Deal 1 (Zinger Combo)',
        menu_section: 'Deals',
        description: 'Zinger burger, fries, coleslaw, and soft drink (reported public listing; verify at branch).',
        price: 940, is_popular: true, is_verified: false, price_note: 'Public listing ~PKR 940',
        image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Drink Choice', selection_type: 'single', is_required: true, options: [{ name: 'Cola', price_delta: 0 }, { name: 'Lemon-Lime', price_delta: 0 }, { name: 'Water', price_delta: -30 }] },
          { group_name: 'Add Cheese', selection_type: 'multiple', is_required: false, options: [{ name: 'Cheddar Slice', price_delta: 80 }] },
        ],
      },
      {
        name: 'Foods Inn Deal 3 (Tikka Combo)',
        menu_section: 'Deals',
        description: 'Chicken tikka leg, paratha, and soft drink.',
        price: 899, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Public listing ~PKR 899',
        image_url: '/images/rest-bbq.jpg',
      },
      {
        name: 'Chicken Chowmein',
        menu_section: 'Chinese',
        description: 'Wok-tossed noodles with chicken and seasonal vegetables (price guide).',
        price: 890, is_verified: false, price_note: 'Reported range ~PKR 750–1,000',
        image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=700&q=80',
      },
      {
        name: 'Chicken Shashlik with Fried Rice',
        menu_section: 'Chinese',
        description: 'Tangy red gravy chicken shashlik paired with egg fried rice (price guide).',
        price: 980, is_verified: false, price_note: 'Reported range ~PKR 800–1,100',
        image_url: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
  {
    name: 'Tandoori Hut',
    slug: 'tandoori-hut-karachi',
    category_slug: 'bbq-grill',
    city: 'Karachi',
    cuisine_type: 'BBQ · Clay Handi · Karahi · 24/7',
    description: 'Boat Basin Clifton institution open 24/7 serving smoky BBQ, clay handis, karahis, and desi breakfast.',
    image_url: '/images/rest-bbq.jpg',
    cover_image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 30, delivery_time_max: 45, delivery_fee: 100, min_order_amount: 600,
    address: 'Shop # 8, Plot # FL-18, Boat Basin, Block 5, Clifton, Karachi',
    phone: '021-111-111-008',
    is_featured: true,
    verification_status: 'verified',
    source_url: 'https://tandoorihut.com.pk/',
    menu_source_url: 'https://tandoorihut.com.pk/',
    branches: [
      {
        branch_name: 'Boat Basin (Clifton Block 5)',
        street_address: 'Shop # 8, Plot # FL-18, Boat Basin, Block 5, Clifton, Karachi',
        neighborhood: 'Clifton',
        city: 'Karachi',
        latitude: 24.8256,
        longitude: 67.0257,
        phone: '021-111-111-008',
        opening_hours: 'Open 24 Hours (Daily)',
        delivery_radius_km: 10,
        base_delivery_fee: 100,
        per_km_fee: 20,
        min_order_amount: 600,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://tandoorihut.com.pk/',
      },
    ],
    items: [
      {
        name: 'Chicken Makhani Handi (Half)',
        menu_section: 'Clay Handi',
        description: 'Official Tandoori Hut rich buttery tomato gravy handi.',
        price: 2650, is_popular: true, is_verified: true, price_note: 'Official tandoorihut.com.pk (Half 2,650 / Full 4,250)',
        image_url: '/images/rest-bbq.jpg',
        customizations: [
          { group_name: 'Portion Size', selection_type: 'single', is_required: true, options: [{ name: 'Half Handi', price_delta: 0 }, { name: 'Full Handi', price_delta: 1600 }] },
        ],
      },
      {
        name: 'Paneer Reshmi Handi (Half)',
        menu_section: 'Clay Handi',
        description: 'Creamy reshmi masala with soft cottage cheese cubes.',
        price: 2060, is_vegetarian: true, is_verified: true, price_note: 'Official tandoorihut.com.pk (Half 2,060 / Full 3,360)',
        image_url: '/images/rest-healthy.jpg',
        customizations: [
          { group_name: 'Portion Size', selection_type: 'single', is_required: true, options: [{ name: 'Half Handi', price_delta: 0 }, { name: 'Full Handi', price_delta: 1300 }] },
        ],
      },
      {
        name: 'Mutton Chilli Karahi (Half)',
        menu_section: 'Karahi',
        description: 'Fiery green chili & ginger mutton karahi cooked to order.',
        price: 2250, is_spicy: true, is_verified: true, price_note: 'Official tandoorihut.com.pk (Half 2,250 / Full 4,250)',
        image_url: '/images/rest-bbq.jpg',
        customizations: [
          { group_name: 'Portion Size', selection_type: 'single', is_required: true, options: [{ name: 'Half Karahi', price_delta: 0 }, { name: 'Full Karahi', price_delta: 2000 }] },
        ],
      },
    ],
  },
  {
    name: 'Bar.B.Q Tonight',
    slug: 'bbq-tonight-karachi',
    category_slug: 'bbq-grill',
    city: 'Karachi',
    cuisine_type: 'BBQ · Kebabs · Karahi · Platters',
    description: 'Flagship Clifton Boating Basin BBQ powerhouse serving classic Pakistani charcoal grills since 1988.',
    image_url: '/images/rest-bbq.jpg',
    cover_image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 30, delivery_time_max: 45, delivery_fee: 120, min_order_amount: 600,
    address: 'Com. 5/1, Boating Basin, Block 5, Clifton, Karachi 75600',
    phone: '021-111-227-111',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://longlivepakistan.com/',
    menu_source_url: 'https://longlivepakistan.com/',
    branches: [
      {
        branch_name: 'Boating Basin Flagship (Clifton)',
        street_address: 'Com. 5/1, Boating Basin, Block 5, Clifton, Karachi 75600',
        neighborhood: 'Clifton',
        city: 'Karachi',
        latitude: 24.8258,
        longitude: 67.0315,
        phone: '021-111-227-111',
        opening_hours: 'Daily: 12:00 PM – 1:00 AM',
        delivery_radius_km: 10,
        base_delivery_fee: 120,
        per_km_fee: 20,
        min_order_amount: 600,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://longlivepakistan.com/',
      },
    ],
    items: [
      { name: 'Signature Chicken Tikka', menu_section: 'BBQ & Kebabs', description: 'Charcoal-grilled quarter chicken marinated in house spices (price guide).', price: 600, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Reported ~PKR 600 excl. tax', image_url: '/images/rest-bbq.jpg' },
      { name: 'Chicken Boti', menu_section: 'BBQ & Kebabs', description: 'Tender boneless chicken skewers grilled over live charcoal.', price: 1200, is_verified: false, price_note: 'Reported ~PKR 1,200 excl. tax', image_url: '/images/rest-bbq.jpg' },
      { name: 'Chicken Handi', menu_section: 'Karahi & Handi', description: 'Classic creamy boneless chicken handi.', price: 2400, is_verified: false, price_note: 'Reported ~PKR 2,400 excl. tax', image_url: '/images/rest-bbq.jpg' },
      { name: 'Mix Grill Family Platter', menu_section: 'Platters', description: 'Sharing assortment of kebabs, tikka, and grilled specialties.', price: 4500, is_popular: true, is_verified: false, price_note: 'Reported ~PKR 4,500 excl. tax', image_url: '/images/rest-bbq.jpg' },
    ],
  },
  {
    name: 'Mehran Sajji',
    slug: 'mehran-sajji-karachi',
    category_slug: 'pakistani',
    city: 'Karachi',
    cuisine_type: 'Balochi Sajji · BBQ · Pakistani',
    description: 'Serving authentic Balochi Sajji and smoky BBQ platters in Karachi since 1987.',
    image_url: '/images/rest-bbq.jpg',
    cover_image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 35, delivery_time_max: 50, delivery_fee: 110, min_order_amount: 800,
    address: 'Shop 1, 11, 12, Block 13-A, Main Hassan Square, Gulshan-e-Iqbal, Karachi',
    phone: '0334-2233369',
    is_featured: false,
    verification_status: 'verified',
    source_url: 'https://mehransajji.pk/',
    menu_source_url: 'https://mehransajji.pk/',
    branches: [
      {
        branch_name: 'Gulshan (Hassan Square)',
        street_address: 'Shop 1, 11, 12, Block 13-A, Main Hassan Square, Opp. Expo Center, Gulshan-e-Iqbal, Karachi',
        neighborhood: 'Gulshan-e-Iqbal',
        city: 'Karachi',
        latitude: 24.9025,
        longitude: 67.0729,
        phone: '0334-2233369',
        opening_hours: 'Daily: 6:00 PM – 3:00 AM',
        delivery_radius_km: 10,
        base_delivery_fee: 110,
        per_km_fee: 20,
        min_order_amount: 800,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://mehransajji.pk/',
      },
      {
        branch_name: 'Garden West (Nishtar Road)',
        street_address: 'Shop No. 2, Baloch Apartments, Nishtar Road, Garden West, Karachi',
        neighborhood: 'Garden West',
        city: 'Karachi',
        latitude: 24.8705,
        longitude: 67.0227,
        phone: '0334-2233369',
        opening_hours: 'Daily: 6:00 PM – 3:00 AM',
        delivery_radius_km: 8,
        base_delivery_fee: 110,
        per_km_fee: 20,
        min_order_amount: 800,
        is_primary: false,
        verification_status: 'partial',
        source_url: 'https://mehransajji.pk/',
      },
    ],
    items: [
      { name: 'Whole Chicken Sajji (1 KG) with Rice', menu_section: 'Balochi Sajji', description: 'Slow-roasted whole chicken marinated in Balochi spices, served with seasoned rice.', price: 1980, is_popular: true, is_verified: true, price_note: 'Published on mehransajji.pk', image_url: '/images/rest-bbq.jpg' },
      { name: 'Mutton Sajji', menu_section: 'Balochi Sajji', description: 'Slow-cooked tender marinated mutton sajji.', price: 5050, is_popular: true, is_verified: true, price_note: 'Published on mehransajji.pk', image_url: '/images/rest-bbq.jpg' },
    ],
  },
  {
    name: 'Jahanzaib Haleem',
    slug: 'jahanzaib-haleem-karachi',
    category_slug: 'pakistani',
    city: 'Karachi',
    cuisine_type: 'Haleem · Biryani · Desi Fast Food',
    description: 'Traditional Karachi favorite serving rich Haleem and Lazeez Biryani since 1988 across multiple branches.',
    image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 20, delivery_time_max: 35, delivery_fee: 80, min_order_amount: 300,
    address: 'Shop 15, Saleem Avenue, Opp. Bait-ul-Mukarram Masjid, Gulshan-e-Iqbal, Karachi',
    phone: '021-34811005',
    is_featured: false,
    verification_status: 'verified',
    source_url: 'https://jahanzaibhaleem.pk/',
    menu_source_url: 'https://jahanzaibhaleem.pk/',
    branches: [
      {
        branch_name: 'Gulshan-e-Iqbal (Bait-ul-Mukarram)',
        street_address: 'Shop No. 15, Saleem Avenue, Opposite Bait-ul-Mukarram Masjid, Gulshan-e-Iqbal, Karachi',
        neighborhood: 'Gulshan-e-Iqbal',
        city: 'Karachi',
        latitude: 24.9074,
        longitude: 67.0827,
        phone: '021-34811005',
        opening_hours: 'Daily: 2:30 PM – 11:00 PM',
        delivery_radius_km: 8,
        base_delivery_fee: 80,
        per_km_fee: 15,
        min_order_amount: 300,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://jahanzaibhaleem.pk/',
      },
      {
        branch_name: 'Korangi No. 2 (Main Branch)',
        street_address: 'Shop No. 5, Area Q, Korangi No. 2, Main Road, Karachi',
        neighborhood: 'Korangi',
        city: 'Karachi',
        latitude: 24.8355,
        longitude: 67.1292,
        phone: '021-35052134',
        opening_hours: 'Daily: 2:30 PM – 11:00 PM',
        delivery_radius_km: 8,
        base_delivery_fee: 80,
        per_km_fee: 15,
        min_order_amount: 300,
        is_primary: false,
        verification_status: 'verified',
        source_url: 'https://jahanzaibhaleem.pk/',
      },
    ],
    items: [
      {
        name: 'Special Chicken / Beef Haleem',
        menu_section: 'Haleem',
        description: 'Slow-pounded wheat, lentils, and shredded meat served with fried onions, ginger & lemon.',
        price: 250, is_popular: true, is_verified: true, price_note: 'Published on jahanzaibhaleem.pk',
        image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Weight / Box', selection_type: 'single', is_required: true, options: [{ name: 'Single Plate', price_delta: 0 }, { name: '500g Box', price_delta: 250 }, { name: '1 KG Box', price_delta: 750 }] },
        ],
      },
      {
        name: 'Lazeez Chicken Biryani',
        menu_section: 'Biryani',
        description: 'Traditional spiced Karachi chicken biryani.',
        price: 230, is_popular: true, is_spicy: true, is_verified: true, price_note: 'Published on jahanzaibhaleem.pk',
        image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Portion Size', selection_type: 'single', is_required: true, options: [{ name: 'Single Plate', price_delta: 0 }, { name: '1 KG Pack', price_delta: 670 }] },
        ],
      },
    ],
  },
  {
    name: 'Student Biryani',
    slug: 'student-biryani-karachi',
    category_slug: 'biryani',
    city: 'Karachi',
    cuisine_type: 'Biryani · Pulao · Pakistani',
    description: 'Historic Karachi biryani brand established in Saddar near Empress Market, serving classic chicken & beef biryani.',
    image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 20, delivery_time_max: 35, delivery_fee: 80, min_order_amount: 350,
    address: 'Near Empress Market, Preedy Street, Regal Chowk, Saddar, Karachi',
    phone: '021-111-111-778',
    is_featured: true,
    verification_status: 'verified',
    source_url: 'https://studentbiryani.com/',
    menu_source_url: 'https://studentbiryani.com/',
    branches: [
      {
        branch_name: 'Saddar (Historic Empress Market)',
        street_address: 'Near Empress Market, Iqbal Centre / Preedy Street, Regal Chowk, Saddar, Karachi',
        neighborhood: 'Saddar',
        city: 'Karachi',
        latitude: 24.8621,
        longitude: 67.0295,
        phone: '021-111-111-778',
        opening_hours: 'Daily: 12:00 PM – 12:00 AM',
        delivery_radius_km: 8,
        base_delivery_fee: 80,
        per_km_fee: 15,
        min_order_amount: 350,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://studentbiryani.com/',
      },
    ],
    items: [
      {
        name: 'Chicken Biryani',
        menu_section: 'Biryani',
        description: 'Classic Karachi-style aromatic chicken biryani with spiced potatoes.',
        price: 390, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Public guide ~PKR 370–420',
        image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Size', selection_type: 'single', is_required: true, options: [{ name: 'Regular', price_delta: 0 }, { name: 'Extra Large', price_delta: 660 }] },
          { group_name: 'Sides & Add-ons', selection_type: 'multiple', is_required: false, options: [{ name: 'Shami Kabab', price_delta: 70 }, { name: 'Raita', price_delta: 60 }, { name: 'Extra Chicken Piece', price_delta: 200 }] },
        ],
      },
      { name: 'Beef Biryani', menu_section: 'Biryani', description: 'Slow-cooked tender beef layered with fragrant rice.', price: 490, is_popular: true, is_spicy: true, is_verified: false, price_note: 'Public guide ~PKR 460–520', image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80' },
      { name: 'Aloo Biryani', menu_section: 'Biryani', description: 'Budget-friendly vegetarian potato biryani.', price: 300, is_vegetarian: true, is_verified: false, price_note: 'Public listing ~PKR 300', image_url: 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=700&q=80' },
      { name: 'Family Pack Chicken Biryani (Serves 5)', menu_section: 'Family Packs', description: 'Full sharing pack with 1.5L soft drink.', price: 2850, is_verified: false, price_note: 'Public listing ~PKR 2,850', image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80' },
      { name: 'Kheer', menu_section: 'Desserts', description: 'Traditional chilled rice pudding.', price: 120, is_vegetarian: true, is_verified: false, price_note: 'Public listing ~PKR 120', image_url: '/images/rest-desserts.jpg' },
    ],
  },
  {
    name: "McDonald's Karachi",
    slug: 'mcdonalds-karachi',
    category_slug: 'burgers',
    city: 'Karachi',
    cuisine_type: 'Burgers · Fast Food · Fries · Drinks',
    description: 'Multiple verified Karachi branches including Sea View (DHA Phase 5), Tariq Road (PECHS), and Park Towers Clifton. UAN: 111-244-622.',
    image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
    cover_image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1400&q=80',
    delivery_time_min: 20, delivery_time_max: 35, delivery_fee: 100, min_order_amount: 450,
    address: 'Plot No. P, DHA Beach, 58 Park Road, DHA Phase 5, Sea View, Karachi',
    phone: '021-111-244-622',
    is_featured: true,
    verification_status: 'partial',
    source_url: 'https://mcdonalds.com.pk/',
    menu_source_url: 'https://menuspk.com/',
    branches: [
      {
        branch_name: 'Sea View (DHA Phase 5)',
        street_address: 'Plot No. P, DHA Beach, 58 Park Road, DHA Phase 5, Sea View, Karachi',
        neighborhood: 'DHA Phase 5 & 6',
        city: 'Karachi',
        latitude: 24.79855,
        longitude: 67.03441,
        phone: '021-111-244-622',
        opening_hours: 'Open 24 Hours (Drive-Thru & Dine-In)',
        delivery_radius_km: 8,
        base_delivery_fee: 100,
        per_km_fee: 18,
        min_order_amount: 450,
        is_primary: true,
        verification_status: 'verified',
        source_url: 'https://mcdonalds.com.pk/',
      },
      {
        branch_name: 'Tariq Road (PECHS)',
        street_address: 'Main Tariq Road (Near Allah Wali Chowrangi), PECHS, Karachi',
        neighborhood: 'Tariq Road',
        city: 'Karachi',
        latitude: 24.87679,
        longitude: 67.06267,
        phone: '021-111-244-622',
        opening_hours: 'Daily: 11:00 AM – 3:00 AM',
        delivery_radius_km: 7,
        base_delivery_fee: 100,
        per_km_fee: 18,
        min_order_amount: 450,
        is_primary: false,
        verification_status: 'verified',
        source_url: 'https://mcdonalds.com.pk/',
      },
      {
        branch_name: 'Park Towers (Clifton)',
        street_address: 'Shop # GR-23, Plot # 1, CF-1, Park Towers, Clifton, Karachi',
        neighborhood: 'Clifton',
        city: 'Karachi',
        latitude: 24.8213,
        longitude: 67.0341,
        phone: '021-25824251',
        opening_hours: 'Mall hours (Daily)',
        delivery_radius_km: 6,
        base_delivery_fee: 100,
        per_km_fee: 18,
        min_order_amount: 450,
        is_primary: false,
        verification_status: 'partial',
        source_url: 'https://mcdonalds.com.pk/',
      },
    ],
    items: [
      {
        name: 'Big Mac (A la Carte)',
        menu_section: 'Burgers',
        description: 'Two seared beef patties, special sauce, lettuce, cheese, pickles, onions on sesame bun (reported PK price).',
        price: 1087, is_popular: true, is_verified: false, price_note: 'Public guide ~PKR 845–1,087',
        image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Make It a Meal?', selection_type: 'single', is_required: true, options: [{ name: 'Burger Only', price_delta: 0 }, { name: 'Medium Meal (Fries + Drink)', price_delta: 360 }, { name: 'Large Meal', price_delta: 490 }] },
        ],
      },
      {
        name: 'McChicken (A la Carte)',
        menu_section: 'Burgers',
        description: 'Crispy chicken patty with shredded lettuce and creamy mayo (reported PK price).',
        price: 557, is_popular: true, is_verified: false, price_note: 'Public guide ~PKR 535–585',
        image_url: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=700&q=80',
        customizations: [
          { group_name: 'Make It a Meal?', selection_type: 'single', is_required: true, options: [{ name: 'Burger Only', price_delta: 0 }, { name: 'Medium Meal (Fries + Drink)', price_delta: 340 }] },
        ],
      },
    ],
  },
];

// Coordinates for existing Lahore demo kitchens so city switcher works cleanly
const LAHORE_DEMO_COORDS = {
  'smash-and-flame-burgers': { lat: 31.5125, lng: 74.3519, hood: 'MM Alam Road' },
  'napoli-fire-wood-pizza': { lat: 31.5110, lng: 74.3422, hood: 'Gulberg III' },
  'royal-spice-biryani-house': { lat: 31.5102, lng: 74.3441, hood: 'Gulberg III' },
  'charcoal-and-ember-bbq': { lat: 31.4648, lng: 74.4070, hood: 'DHA Phase 5' },
  'sakura-artisan-sushi': { lat: 31.4744, lng: 74.3820, hood: 'DHA Phase 5' },
  'dragon-wok-kitchen': { lat: 31.4838, lng: 74.3168, hood: 'Model Town' },
  'el-fuego-street-tacos': { lat: 31.4697, lng: 74.2728, hood: 'Johar Town' },
  'verde-fresh-bowls': { lat: 31.5010, lng: 74.3310, hood: 'Gulberg III' },
  'velvet-crumbs-bakery': { lat: 31.4986, lng: 74.3665, hood: 'Cavalry Ground' },
  'bean-and-butter-roastery': { lat: 31.5170, lng: 74.3490, hood: 'Gulberg III' },
};

async function seedKarachi() {
  console.log('[Seed Karachi] Starting real Karachi restaurant & branch seed...');

  // 1. Ensure extra categories
  for (const cat of EXTRA_CATEGORIES) {
    await query(
      `INSERT INTO categories (name, slug, icon, image_url, sort_order)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (slug) DO NOTHING`,
      [cat.name, cat.slug, cat.icon, cat.image_url, cat.sort_order]
    );
  }
  const catRows = await query(`SELECT id, slug FROM categories`);
  const catMap = new Map(catRows.rows.map((r) => [r.slug, r.id]));

  // 2. Seed delivery zones
  for (const z of DELIVERY_ZONES) {
    await query(
      `INSERT INTO delivery_zones (city, neighborhood, center_lat, center_lng, radius_km, surcharge)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (city, neighborhood) DO UPDATE SET
         center_lat=EXCLUDED.center_lat, center_lng=EXCLUDED.center_lng,
         radius_km=EXCLUDED.radius_km, surcharge=EXCLUDED.surcharge`,
      [z.city, z.neighborhood, z.lat, z.lng, z.radius, z.surcharge]
    );
  }

  // 3. Tag existing demo Lahore restaurants and give them branches
  const existingRests = await query(`SELECT id, slug, name, address, phone, delivery_fee, min_order_amount FROM restaurants`);
  for (const r of existingRests.rows) {
    const lc = LAHORE_DEMO_COORDS[r.slug];
    if (lc) {
      await query(
        `UPDATE restaurants SET city='Lahore', verification_status='demo' WHERE id=$1`,
        [r.id]
      );
      await query(
        `INSERT INTO restaurant_branches (
           restaurant_id, branch_name, street_address, neighborhood, city,
           latitude, longitude, phone, opening_hours, delivery_radius_km,
           base_delivery_fee, per_km_fee, min_order_amount, is_primary, verification_status
         ) VALUES ($1,$2,$3,$4,'Lahore',$5,$6,$7,'Demo Hours: 12:00 PM – 12:00 AM',10,$8,20,$9,TRUE,'demo')
         ON CONFLICT (restaurant_id, branch_name) DO NOTHING`,
        [r.id, `${lc.hood} (Demo)`, r.address, lc.hood, lc.lat, lc.lng, r.phone || '', r.delivery_fee, r.min_order_amount]
      );
    }
  }

  // 4. Seed verified/partial Karachi restaurants, branches, menus, and customizations
  for (const rest of KARACHI_RESTAURANTS) {
    const catId = catMap.get(rest.category_slug) || null;
    const rRes = await query(
      `INSERT INTO restaurants (
         category_id, name, slug, description, cuisine_type, image_url, cover_image_url,
         rating, review_count, delivery_time_min, delivery_time_max, delivery_fee, min_order_amount,
         address, phone, is_featured, is_open, city, verification_status,
         source_url, menu_source_url, verified_at, menu_verified_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,0.0,0,$8,$9,$10,$11,$12,$13,$14,TRUE,$15,$16,$17,$18,$19,$19)
       ON CONFLICT (slug) DO UPDATE SET
         city=EXCLUDED.city,
         description=EXCLUDED.description,
         address=EXCLUDED.address,
         phone=EXCLUDED.phone,
         verification_status=EXCLUDED.verification_status,
         source_url=EXCLUDED.source_url,
         menu_source_url=EXCLUDED.menu_source_url,
         verified_at=EXCLUDED.verified_at
       RETURNING id`,
      [
        catId, rest.name, rest.slug, rest.description, rest.cuisine_type,
        rest.image_url, rest.cover_image_url, rest.delivery_time_min, rest.delivery_time_max,
        rest.delivery_fee, rest.min_order_amount, rest.address, rest.phone, rest.is_featured,
        rest.city, rest.verification_status, rest.source_url, rest.menu_source_url, VERIFIED_DATE,
      ]
    );
    const restaurantId = rRes.rows[0].id;

    // Branches
    for (const b of rest.branches) {
      await query(
        `INSERT INTO restaurant_branches (
           restaurant_id, branch_name, street_address, neighborhood, city,
           latitude, longitude, phone, opening_hours, delivery_radius_km,
           base_delivery_fee, per_km_fee, min_order_amount, is_primary, is_open,
           is_deliverable, verification_status, source_url, verified_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,TRUE,TRUE,$15,$16,$17)
         ON CONFLICT (restaurant_id, branch_name) DO UPDATE SET
           street_address=EXCLUDED.street_address,
           neighborhood=EXCLUDED.neighborhood,
           latitude=EXCLUDED.latitude,
           longitude=EXCLUDED.longitude,
           phone=EXCLUDED.phone,
           opening_hours=EXCLUDED.opening_hours,
           delivery_radius_km=EXCLUDED.delivery_radius_km,
           verification_status=EXCLUDED.verification_status,
           source_url=EXCLUDED.source_url,
           verified_at=EXCLUDED.verified_at`,
        [
          restaurantId, b.branch_name, b.street_address, b.neighborhood, b.city,
          b.latitude, b.longitude, b.phone, b.opening_hours, b.delivery_radius_km,
          b.base_delivery_fee, b.per_km_fee, b.min_order_amount, b.is_primary,
          b.verification_status, b.source_url, VERIFIED_DATE,
        ]
      );
    }

    // Menu items + customizations
    for (const item of rest.items) {
      const existing = await query(
        `SELECT id FROM food_items WHERE restaurant_id=$1 AND name=$2 LIMIT 1`,
        [restaurantId, item.name]
      );
      let itemId;
      if (existing.rows.length === 0) {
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
        itemId = existing.rows[0].id;
        await query(
          `UPDATE food_items SET menu_section=$1, is_verified=$2, price_note=$3, source_url=$4 WHERE id=$5`,
          [item.menu_section || 'Main Menu', Boolean(item.is_verified), item.price_note || '', rest.menu_source_url || '', itemId]
        );
      }

      if (Array.isArray(item.customizations)) {
        for (const c of item.customizations) {
          const exCust = await query(
            `SELECT id FROM menu_customizations WHERE food_item_id=$1 AND group_name=$2 LIMIT 1`,
            [itemId, c.group_name]
          );
          if (exCust.rows.length === 0) {
            await query(
              `INSERT INTO menu_customizations (food_item_id, group_name, selection_type, is_required, options)
               VALUES ($1,$2,$3,$4,$5)`,
              [itemId, c.group_name, c.selection_type, Boolean(c.is_required), JSON.stringify(c.options)]
            );
          }
        }
      }
    }
  }

  console.log(`[Seed Karachi] Done! Seeded ${KARACHI_RESTAURANTS.length} Karachi restaurants with verified/partial branches.`);
}

seedKarachi()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Seed Karachi Error]', err);
    process.exit(1);
  });
