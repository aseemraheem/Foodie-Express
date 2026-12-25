export type UserRole = 'customer' | 'admin';
export type VerificationStatus = 'verified' | 'partial' | 'unverified' | 'demo';

export interface User {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar_url?: string;
  is_active?: boolean;
  created_at?: string;
  orders_count?: number;
  total_spent?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  image_url: string;
  sort_order: number;
  is_active?: boolean;
  restaurant_count?: number;
}

export interface CityPreset {
  name: string;
  province: string;
  lat: number;
  lng: number;
  defaultNeighborhood: string;
  neighborhoods: { name: string; lat: number; lng: number }[];
}

export interface RestaurantBranch {
  id: string;
  restaurant_id: string;
  restaurant_name?: string;
  branch_name: string;
  street_address: string;
  neighborhood: string;
  city: string;
  latitude: number;
  longitude: number;
  phone: string;
  opening_hours: string;
  delivery_radius_km: number;
  base_delivery_fee: number;
  per_km_fee: number;
  min_order_amount: number;
  is_primary: boolean;
  is_open: boolean;
  is_deliverable: boolean;
  verification_status: VerificationStatus;
  source_url?: string;
  verified_at?: string;
  distance_km?: number | null;
  is_within_radius?: boolean;
  is_deliverable_here?: boolean;
  dynamic_delivery_fee?: number;
  eta_min?: number;
  eta_max?: number;
}

export interface Restaurant {
  id: string;
  category_id: string | null;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  city?: string;
  description: string;
  cuisine_type: string;
  image_url: string;
  cover_image_url?: string;
  rating: number;
  review_count: number;
  delivery_time_min: number;
  delivery_time_max: number;
  delivery_fee: number;
  min_order_amount: number;
  address: string;
  phone?: string;
  is_featured: boolean;
  is_open: boolean;
  menu_count?: number;
  branches_count?: number;
  branch?: RestaurantBranch | null;
  branches?: RestaurantBranch[];
  distance_km?: number | null;
  delivery_radius_km?: number | null;
  is_deliverable_here?: boolean;
  dynamic_delivery_fee?: number;
  eta_min?: number;
  eta_max?: number;
  verification_status?: VerificationStatus;
  source?: 'db' | 'osm_live';
  source_url?: string;
  menu_source_url?: string;
  verified_at?: string;
  menu_verified_at?: string;
  menu?: FoodItem[];
}

export interface CustomizationOption {
  name: string;
  price_delta: number;
}

export interface MenuCustomization {
  id: string;
  food_item_id: string;
  group_name: string;
  selection_type: 'single' | 'multiple';
  is_required: boolean;
  options: CustomizationOption[];
  sort_order: number;
}

export interface SelectedCustomization {
  group_name: string;
  option_name: string;
  price_delta: number;
}

export interface FoodItem {
  id: string;
  restaurant_id: string;
  category_id?: string | null;
  menu_section?: string;
  name: string;
  description: string;
  price: number;
  original_price?: number | null;
  image_url: string;
  is_popular: boolean;
  is_vegetarian: boolean;
  is_spicy: boolean;
  is_available: boolean;
  is_verified?: boolean;
  price_note?: string;
  source_url?: string;
  verified_at?: string;
  prep_time_min?: number;
  restaurant_name?: string;
  restaurant_slug?: string;
  restaurant_city?: string;
  restaurant_rating?: number;
  category_name?: string;
  customizations?: MenuCustomization[];
}

export interface CartItem {
  id: string;
  food_item_id: string;
  branch_id?: string | null;
  quantity: number;
  special_instructions: string;
  selected_customizations?: SelectedCustomization[];
  customization_price?: number;
  effective_unit_price?: number;
  name: string;
  description: string;
  unit_price: number;
  original_price?: number | null;
  image_url: string;
  is_available: boolean;
  line_total: number;
  restaurant_id: string;
  restaurant_name: string;
}

export interface CartSummary {
  subtotal: number;
  delivery_fee: number;
  service_fee: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  promo_applied: { code: string; label: string; discount: number } | null;
  promo_error: string | null;
  free_delivery_threshold: number;
}

export interface CartState {
  items: CartItem[];
  restaurant: {
    id: string;
    name: string;
    slug: string;
    city?: string;
    image_url: string;
    delivery_fee: number;
    min_order_amount: number;
    delivery_time_min: number;
    delivery_time_max: number;
    is_open: boolean;
    branch_id?: string | null;
    branch_name?: string | null;
    delivery_radius_km?: number | null;
    distance_km?: number | null;
    is_deliverable_here?: boolean;
  } | null;
  item_count: number;
  summary: CartSummary;
}

export interface Address {
  id: string;
  label: string;
  street_address: string;
  apartment: string;
  neighborhood?: string;
  city: string;
  postal_code: string;
  delivery_instructions: string;
  latitude?: number | null;
  longitude?: number | null;
  is_default: boolean;
  created_at?: string;
}

export interface DeliveryZone {
  id: string;
  city: string;
  neighborhood: string;
  center_lat: number;
  center_lng: number;
  radius_km: number;
  base_fee_override?: number | null;
  surcharge: number;
  is_active: boolean;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  customer_name: string;
  is_verified_purchase: boolean;
  created_at: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderListItem {
  id: string;
  order_number: string;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  service_fee: number;
  tax_amount?: number;
  discount_amount: number;
  total_amount: number;
  distance_km?: number | null;
  branch_snapshot?: {
    branch_name: string;
    street_address: string;
    neighborhood: string;
    city: string;
    phone?: string;
  } | null;
  estimated_delivery_at?: string;
  created_at: string;
  restaurant_name: string;
  restaurant_slug?: string;
  restaurant_image?: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_notes?: string;
  rejection_reason?: string;
  delivery_address_snapshot?: Address;
  payment_method?: string;
  payment_status?: string;
  item_count: number;
  items?: {
    id: string;
    item_name_snapshot: string;
    item_image_snapshot: string;
    unit_price: number;
    customization_price?: number;
    selected_customizations?: SelectedCustomization[];
    quantity: number;
    line_total: number;
    special_instructions: string;
  }[];
  status_history?: {
    id: string;
    status: OrderStatus;
    note: string;
    created_at: string;
    changed_by_name?: string;
  }[];
}

export interface NotificationItem {
  id: string;
  order_id: string | null;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, any>;
  created_at: string;
}

export interface OrderDetail extends OrderListItem {
  user_id: string;
  restaurant_id: string;
  branch_id?: string | null;
  restaurant_phone?: string;
  restaurant_address?: string;
  delivery_time_min?: number;
  delivery_time_max?: number;
  delivery_address_snapshot: Address;
  promo_code?: string;
  customer_notes?: string;
  transaction_ref?: string;
  paid_at?: string;
  has_review?: boolean;
  items: {
    id: string;
    food_item_id: string | null;
    item_name_snapshot: string;
    item_image_snapshot: string;
    unit_price: number;
    customization_price?: number;
    selected_customizations?: SelectedCustomization[];
    quantity: number;
    line_total: number;
    special_instructions: string;
  }[];
  status_history: {
    id: string;
    status: OrderStatus;
    note: string;
    created_at: string;
    changed_by_name?: string;
  }[];
}

export interface AdminStats {
  stats: {
    total_orders: number;
    new_orders?: number;
    pending_orders?: number;
    confirmed_orders?: number;
    preparing_orders?: number;
    ready_orders?: number;
    out_for_delivery_orders?: number;
    active_orders: number;
    delivered_orders: number;
    cancelled_orders?: number;
    total_revenue: number;
    today_revenue: number;
    total_restaurants: number;
    open_restaurants?: number;
    verified_restaurants?: number;
    total_branches?: number;
    total_menu_items: number;
    total_customers: number;
  };
  orders_by_status: { status: OrderStatus; count: number }[];
  top_restaurants: { id: string; name: string; city?: string; verification_status?: string; orders_count: number; revenue: number }[];
  daily_sales: { label: string; revenue: number; orders: number }[];
}
