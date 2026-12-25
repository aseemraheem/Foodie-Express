-- FOODIE EXPRESS v2 — Non-destructive Location-Based Delivery Migration
-- Adds: restaurant_branches, delivery_zones, menu_customizations, reviews
-- Extends: restaurants, food_items, addresses, cart_items, orders, order_items, order_status_history

-- 1. Extend restaurants with city & verification metadata
ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS city VARCHAR(80) NOT NULL DEFAULT 'Karachi',
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified', 'partial', 'unverified', 'demo')),
  ADD COLUMN IF NOT EXISTS source_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS menu_source_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS menu_verified_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_restaurants_city ON restaurants(LOWER(city));

-- 2. Restaurant Branches & Locations (multi-branch support with real coordinates)
CREATE TABLE IF NOT EXISTS restaurant_branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_name VARCHAR(140) NOT NULL,
  street_address VARCHAR(255) NOT NULL,
  neighborhood VARCHAR(120) NOT NULL DEFAULT '',
  city VARCHAR(80) NOT NULL DEFAULT 'Karachi',
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  phone VARCHAR(40) DEFAULT '',
  opening_hours VARCHAR(180) DEFAULT 'Hours not verified',
  delivery_radius_km NUMERIC(5,2) NOT NULL DEFAULT 8.00 CHECK (delivery_radius_km > 0 AND delivery_radius_km <= 50),
  base_delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 99.00 CHECK (base_delivery_fee >= 0),
  per_km_fee NUMERIC(10,2) NOT NULL DEFAULT 20.00 CHECK (per_km_fee >= 0),
  min_order_amount NUMERIC(10,2) NOT NULL DEFAULT 400.00 CHECK (min_order_amount >= 0),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  is_deliverable BOOLEAN NOT NULL DEFAULT TRUE,
  verification_status VARCHAR(20) NOT NULL DEFAULT 'partial'
    CHECK (verification_status IN ('verified', 'partial', 'unverified', 'demo')),
  source_url TEXT DEFAULT '',
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, branch_name)
);
CREATE INDEX IF NOT EXISTS idx_branches_restaurant ON restaurant_branches(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_branches_city ON restaurant_branches(LOWER(city));
CREATE INDEX IF NOT EXISTS idx_branches_coords ON restaurant_branches(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_branches_neighborhood ON restaurant_branches(LOWER(neighborhood));

DROP TRIGGER IF EXISTS trg_restaurant_branches_updated_at ON restaurant_branches;
CREATE TRIGGER trg_restaurant_branches_updated_at
  BEFORE UPDATE ON restaurant_branches FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 3. Delivery Zones (configurable city/area coverage rules & surcharges)
CREATE TABLE IF NOT EXISTS delivery_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city VARCHAR(80) NOT NULL,
  neighborhood VARCHAR(120) NOT NULL,
  center_lat DOUBLE PRECISION NOT NULL,
  center_lng DOUBLE PRECISION NOT NULL,
  radius_km NUMERIC(5,2) NOT NULL DEFAULT 6.00 CHECK (radius_km > 0),
  base_fee_override NUMERIC(10,2),
  surcharge NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(city, neighborhood)
);
CREATE INDEX IF NOT EXISTS idx_delivery_zones_city ON delivery_zones(LOWER(city));

DROP TRIGGER IF EXISTS trg_delivery_zones_updated_at ON delivery_zones;
CREATE TRIGGER trg_delivery_zones_updated_at
  BEFORE UPDATE ON delivery_zones FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 4. Extend food_items for menu sections, sizes/verification metadata
ALTER TABLE food_items
  ADD COLUMN IF NOT EXISTS menu_section VARCHAR(80) NOT NULL DEFAULT 'Main Menu',
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS price_note VARCHAR(180) DEFAULT '',
  ADD COLUMN IF NOT EXISTS source_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;

-- 5. Menu Customizations (Sizes, Toppings, Add-ons)
CREATE TABLE IF NOT EXISTS menu_customizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id UUID NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  group_name VARCHAR(80) NOT NULL,
  selection_type VARCHAR(16) NOT NULL DEFAULT 'single' CHECK (selection_type IN ('single', 'multiple')),
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_menu_customizations_item ON menu_customizations(food_item_id);

DROP TRIGGER IF EXISTS trg_menu_customizations_updated_at ON menu_customizations;
CREATE TRIGGER trg_menu_customizations_updated_at
  BEFORE UPDATE ON menu_customizations FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 6. Extend addresses with neighborhood and coordinates
ALTER TABLE addresses
  ADD COLUMN IF NOT EXISTS neighborhood VARCHAR(120) DEFAULT '',
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- 7. Extend cart_items with branch & selected customizations
ALTER TABLE cart_items
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES restaurant_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS selected_customizations JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS customization_price NUMERIC(10,2) NOT NULL DEFAULT 0.00;

-- 8. Extend orders for branch, distance, tax, customer phone & Ready for Pickup status
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES restaurant_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS branch_snapshot JSONB,
  ADD COLUMN IF NOT EXISTS customer_phone VARCHAR(40) DEFAULT '',
  ADD COLUMN IF NOT EXISTS distance_km NUMERIC(6,2),
  ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (
  status IN ('Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Delivered', 'Cancelled')
);

ALTER TABLE order_status_history DROP CONSTRAINT IF EXISTS order_status_history_status_check;
ALTER TABLE order_status_history ADD CONSTRAINT order_status_history_status_check CHECK (
  status IN ('Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Delivered', 'Cancelled')
);

-- 9. Extend order_items with customization snapshots
ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS selected_customizations JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS customization_price NUMERIC(10,2) NOT NULL DEFAULT 0.00;

-- 10. Verified Customer Reviews
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES restaurant_branches(id) ON DELETE SET NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT DEFAULT '',
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, order_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_restaurant ON reviews(restaurant_id);
