export type UserRole = 'customer' | 'admin';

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

export interface Restaurant {
  id: string;
  category_id: string | null;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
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
}

export interface FoodItem {
  id: string;
  restaurant_id: string;
  category_id?: string | null;
  name: string;
  description: string;
  price: number;
  original_price?: number | null;
  image_url: string;
  is_popular: boolean;
  is_vegetarian: boolean;
  is_spicy: boolean;
  is_available: boolean;
  prep_time_min?: number;
  restaurant_name?: string;
  restaurant_slug?: string;
  restaurant_rating?: number;
  category_name?: string;
}

export interface CartItem {
  id: string;
  food_item_id: string;
  quantity: number;
  special_instructions: string;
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
    image_url: string;
    delivery_fee: number;
    min_order_amount: number;
    delivery_time_min: number;
    delivery_time_max: number;
    is_open: boolean;
  } | null;
  item_count: number;
  summary: CartSummary;
}

export interface Address {
  id: string;
  label: string;
  street_address: string;
  apartment: string;
  city: string;
  postal_code: string;
  delivery_instructions: string;
  is_default: boolean;
  created_at?: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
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
  discount_amount: number;
  total_amount: number;
  estimated_delivery_at?: string;
  created_at: string;
  restaurant_name: string;
  restaurant_slug?: string;
  restaurant_image?: string;
  customer_name?: string;
  customer_email?: string;
  payment_method?: string;
  payment_status?: string;
  item_count: number;
}

export interface OrderDetail extends OrderListItem {
  user_id: string;
  restaurant_id: string;
  restaurant_phone?: string;
  restaurant_address?: string;
  delivery_time_min?: number;
  delivery_time_max?: number;
  delivery_address_snapshot: Address;
  promo_code?: string;
  customer_notes?: string;
  transaction_ref?: string;
  paid_at?: string;
  items: {
    id: string;
    food_item_id: string | null;
    item_name_snapshot: string;
    item_image_snapshot: string;
    unit_price: number;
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
    active_orders: number;
    delivered_orders: number;
    total_revenue: number;
    today_revenue: number;
    total_restaurants: number;
    total_menu_items: number;
    total_customers: number;
  };
  orders_by_status: { status: OrderStatus; count: number }[];
  top_restaurants: { id: string; name: string; orders_count: number; revenue: number }[];
  daily_sales: { label: string; revenue: number; orders: number }[];
}
