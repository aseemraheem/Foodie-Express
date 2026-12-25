'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Store,
  UtensilsCrossed,
  Tags,
  ClipboardList,
  Users,
  Plus,
  Pencil,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Radio,
  Search,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Phone,
  Mail,
  MapPin,
  Clock,
  GitBranch,
  History,
  Upload,
  RefreshCw,
} from 'lucide-react';
import { apiRequest, createAdminStreamUrl } from '@/lib/api';
import type {
  AdminAuditLog,
  AdminStats,
  Category,
  DeliveryZone,
  FoodItem,
  OrderListItem,
  OrderStatus,
  Restaurant,
  RestaurantBranch,
  User,
} from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, formatDateTime, ORDER_STATUS_STYLE, VERIFICATION_BADGE } from '@/lib/format';

type Tab =
  | 'overview'
  | 'orders'
  | 'restaurants'
  | 'branches'
  | 'zones'
  | 'menu'
  | 'categories'
  | 'import'
  | 'users'
  | 'audit';

const ALL_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const NEXT_STATUS_ACTION: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  Confirmed: { next: 'Preparing', label: 'Start Preparing' },
  Preparing: { next: 'Ready for Pickup', label: 'Ready for Pickup' },
  'Ready for Pickup': { next: 'Out for Delivery', label: 'Out for Delivery' },
  'Out for Delivery': { next: 'Delivered', label: 'Mark Delivered' },
};

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [branches, setBranches] = useState<RestaurantBranch[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [menuItems, setMenuItems] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<{ id: string; orderNumber: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const [live, setLive] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [csvText, setCsvText] = useState(
    'name,city,cuisine_type,branch_name,street_address,neighborhood,latitude,longitude,phone,opening_hours,delivery_radius_km,base_delivery_fee\n'
  );
  const [csvResult, setCsvResult] = useState<{ imported: number; errors: string[] } | null>(null);

  // Restaurant form
  const [showRestForm, setShowRestForm] = useState(false);
  const [restForm, setRestForm] = useState({
    id: '',
    name: '',
    city: 'Karachi',
    category_id: '',
    cuisine_type: '',
    description: '',
    image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 25,
    delivery_time_max: 40,
    delivery_fee: 120,
    min_order_amount: 500,
    address: 'Karachi',
    phone: '',
    is_featured: false,
    is_open: true,
    verification_status: 'unverified' as 'verified' | 'partial' | 'unverified' | 'demo',
    source_url: '',
  });

  // Branch form
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [branchForm, setBranchForm] = useState({
    id: '',
    restaurant_id: '',
    branch_name: '',
    street_address: '',
    neighborhood: '',
    city: 'Karachi',
    latitude: 24.8607,
    longitude: 67.0011,
    phone: '',
    opening_hours: '12:00 PM – 12:00 AM',
    delivery_radius_km: 8,
    base_delivery_fee: 100,
    per_km_fee: 20,
    min_order_amount: 400,
    is_primary: false,
    is_open: true,
    is_deliverable: true,
    verification_status: 'unverified' as 'verified' | 'partial' | 'unverified' | 'demo',
  });

  // Zone form
  const [showZoneForm, setShowZoneForm] = useState(false);
  const [zoneForm, setZoneForm] = useState({
    city: 'Karachi',
    neighborhood: '',
    center_lat: 24.8607,
    center_lng: 67.0011,
    radius_km: 7,
    surcharge: 0,
    is_active: true,
  });

  // Item form
  const [showItemForm, setShowItemForm] = useState(false);
  const [itemForm, setItemForm] = useState({
    id: '',
    restaurant_id: '',
    category_id: '',
    menu_section: 'Main Menu',
    name: '',
    description: '',
    price: 590,
    image_url: '/images/rest-bbq.jpg',
    is_popular: false,
    is_vegetarian: false,
    is_spicy: false,
    is_available: true,
    is_verified: false,
    price_note: '',
  });

  // Category form
  const [showCatForm, setShowCatForm] = useState(false);
  const [catForm, setCatForm] = useState({ id: '', name: '', icon: 'utensils', image_url: '', sort_order: 0 });

  const loadAll = useCallback(async (quiet = false) => {
    try {
      if (!quiet) setRefreshing(true);
      const [sRes, oRes, rRes, bRes, zRes, mRes, cRes, uRes, aRes] = await Promise.all([
        apiRequest<AdminStats>('/admin/stats'),
        apiRequest<{ orders: OrderListItem[] }>('/admin/orders'),
        apiRequest<{ restaurants: Restaurant[] }>('/admin/restaurants'),
        apiRequest<{ branches: RestaurantBranch[] }>('/admin/branches'),
        apiRequest<{ zones: DeliveryZone[] }>('/admin/delivery-zones'),
        apiRequest<{ items: FoodItem[] }>('/admin/food-items'),
        apiRequest<{ categories: Category[] }>('/admin/categories'),
        apiRequest<{ users: User[] }>('/admin/users'),
        apiRequest<{ logs: AdminAuditLog[] }>('/admin/audit-logs'),
      ]);
      setStats(sRes);
      setOrders(oRes.orders);
      setRestaurants(rRes.restaurants);
      setBranches(bRes.branches);
      setZones(zRes.zones);
      setMenuItems(mRes.items);
      setCategories(cRes.categories);
      setUsers(uRes.users);
      setAuditLogs(aRes.logs);
    } catch (err) {
      if (!quiet) showToast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    } finally {
      if (!quiet) setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    loadAll();

    // Real-time SSE stream + reliable polling fallback for serverless hosts
    const poll = setInterval(() => loadAll(true), 10000);
    const es = new EventSource(createAdminStreamUrl());
    es.onopen = () => setLive(true);
    es.addEventListener('new_order', () => {
      showToast('New customer order received!', 'info');
      loadAll(true);
    });
    es.addEventListener('order_update', () => loadAll(true));
    es.onerror = () => setLive(false);
    return () => {
      clearInterval(poll);
      es.close();
    };
  }, [user, loadAll, showToast]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.customer_email || '').toLowerCase().includes(q) ||
        (o.restaurant_name || '').toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, orderSearch]);

  if (authLoading) return <div className="py-20 text-center text-sm text-ink-500">Verifying admin access...</div>;

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-ink-900">Protected Admin Console</h1>
        <p className="mt-2 text-sm text-ink-500">
          Access is restricted to authorized administrator accounts. Customers cannot view or modify admin resources.
        </p>
        <Link href="/admin/login" className="btn-primary mt-6">
          <ShieldCheck className="h-4 w-4" /> Sign in at Admin Portal
        </Link>
      </div>
    );
  }

  const maxSales = Math.max(1, ...(stats?.daily_sales.map((d) => d.revenue) || [1]));

  const handleApproveOrder = async (orderId: string) => {
    setBusyOrderId(orderId);
    try {
      await apiRequest(`/admin/orders/${orderId}/approve`, { method: 'POST', body: JSON.stringify({}) });
      showToast('Order approved and customer notified!', 'success');
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Approval failed.', 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleRejectOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModal) return;
    if (rejectReason.trim().length < 3) {
      showToast('Please enter a brief rejection reason.', 'error');
      return;
    }
    setBusyOrderId(rejectModal.id);
    try {
      await apiRequest(`/admin/orders/${rejectModal.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      showToast(`Order ${rejectModal.orderNumber} rejected & customer notified.`, 'info');
      setRejectModal(null);
      setRejectReason('');
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Rejection failed.', 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    setBusyOrderId(orderId);
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Order marked ${status} & customer notified!`, 'success');
      await loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleVerifyRestaurant = async (id: string) => {
    try {
      await apiRequest(`/admin/restaurants/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verification_status: 'verified' }),
      });
      showToast('Restaurant marked verified!', 'success');
      loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed.', 'error');
    }
  };

  const handleSaveRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...restForm,
        category_id: restForm.category_id || null,
        delivery_time_min: Number(restForm.delivery_time_min),
        delivery_time_max: Number(restForm.delivery_time_max),
        delivery_fee: Number(restForm.delivery_fee),
        min_order_amount: Number(restForm.min_order_amount),
      };
      if (restForm.id) {
        await apiRequest(`/admin/restaurants/${restForm.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Restaurant updated!', 'success');
      } else {
        await apiRequest('/admin/restaurants', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Restaurant created!', 'success');
      }
      setShowRestForm(false);
      loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save restaurant.', 'error');
    }
  };

  const handleDeleteRestaurant = async (id: string) => {
    if (!confirm('Delete this restaurant and its branches/menu?')) return;
    try {
      await apiRequest(`/admin/restaurants/${id}`, { method: 'DELETE' });
      showToast('Restaurant deleted.', 'info');
      loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot delete restaurant with active orders.', 'error');
    }
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...branchForm,
        latitude: Number(branchForm.latitude),
        longitude: Number(branchForm.longitude),
        delivery_radius_km: Number(branchForm.delivery_radius_km),
        base_delivery_fee: Number(branchForm.base_delivery_fee),
        per_km_fee: Number(branchForm.per_km_fee),
        min_order_amount: Number(branchForm.min_order_amount),
      };
      if (branchForm.id) {
        await apiRequest(`/admin/branches/${branchForm.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Branch updated!', 'success');
      } else {
        await apiRequest('/admin/branches', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Branch created!', 'success');
      }
      setShowBranchForm(false);
      loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save branch.', 'error');
    }
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/delivery-zones', {
        method: 'POST',
        body: JSON.stringify({
          ...zoneForm,
          center_lat: Number(zoneForm.center_lat),
          center_lng: Number(zoneForm.center_lng),
          radius_km: Number(zoneForm.radius_km),
          surcharge: Number(zoneForm.surcharge),
        }),
      });
      showToast('Delivery zone saved!', 'success');
      setShowZoneForm(false);
      loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save zone.', 'error');
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...itemForm, category_id: itemForm.category_id || null, price: Number(itemForm.price) };
      if (itemForm.id) {
        await apiRequest(`/admin/food-items/${itemForm.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Food item updated!', 'success');
      } else {
        await apiRequest('/admin/food-items', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Food item added!', 'success');
      }
      setShowItemForm(false);
      loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save food item.', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...catForm, sort_order: Number(catForm.sort_order) };
      if (catForm.id) {
        await apiRequest(`/admin/categories/${catForm.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Category updated!', 'success');
      } else {
        await apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Category created!', 'success');
      }
      setShowCatForm(false);
      loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save category.', 'error');
    }
  };

  const handleCsvImport = async () => {
    try {
      const res = await apiRequest<{ imported: number; errors: string[] }>('/admin/import/csv', {
        method: 'POST',
        body: JSON.stringify({ csv: csvText }),
      });
      setCsvResult(res);
      showToast(`Imported ${res.imported} restaurant branches.`, 'success');
      loadAll(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'CSV import failed.', 'error');
    }
  };

  const pendingCount = stats?.stats.pending_orders ?? orders.filter((o) => o.status === 'Pending').length;

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: `Orders${pendingCount > 0 ? ` (${pendingCount} new)` : ` (${orders.length})`}`, icon: ClipboardList },
    { id: 'restaurants', label: 'Restaurants', icon: Store },
    { id: 'branches', label: 'Branches & Map', icon: GitBranch },
    { id: 'zones', label: 'Zones', icon: MapPin },
    { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'import', label: 'CSV Import', icon: Upload },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'audit', label: 'Audit Log', icon: History },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-3xl bg-ink-950 p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3 py-0.5 text-xs font-bold text-brand-300">
              <Radio className={`h-3 w-3 ${live ? 'animate-pulse text-emerald-400' : 'text-amber-400'}`} />
              {live ? 'Real-Time Stream + Auto-Sync Active' : 'Auto-Sync Polling Active (10s)'}
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">FOODIE EXPRESS Owner Console</h1>
            <p className="mt-0.5 text-xs text-gray-400">Authenticated Admin: {user.email}</p>
          </div>
          <button
            onClick={() => loadAll()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh Data
          </button>
        </div>

        <div className="no-scrollbar mt-5 flex gap-1.5 overflow-x-auto rounded-2xl bg-white/10 p-1.5">
          {navItems.map((n) => {
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  tab === n.id ? 'bg-brand-500 text-white shadow-pink' : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {n.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Sales', value: formatCurrency(stats.stats.total_revenue), sub: `${formatCurrency(stats.stats.today_revenue)} today`, icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
              { label: 'Total Orders', value: stats.stats.total_orders, sub: `${stats.stats.new_orders ?? 0} new in last 24h`, icon: ShoppingBag, color: 'text-brand-600 bg-brand-50' },
              { label: 'Pending Approval', value: stats.stats.pending_orders ?? 0, sub: `${stats.stats.confirmed_orders ?? 0} confirmed · ${stats.stats.active_orders} active`, icon: Clock, color: 'text-amber-600 bg-amber-50' },
              { label: 'Delivered / Cancelled', value: `${stats.stats.delivered_orders} / ${stats.stats.cancelled_orders ?? 0}`, sub: `${stats.stats.total_customers} registered customers`, icon: TrendingUp, color: 'text-sky-600 bg-sky-50' },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">{k.label}</span>
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${k.color}`}><Icon className="h-4 w-4" /></div>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-ink-900">{k.value}</p>
                  <p className="mt-1 text-xs text-ink-500">{k.sub}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-4 text-center"><p className="text-xs font-bold text-ink-500">RESTAURANTS</p><p className="mt-1 text-2xl font-extrabold text-ink-900">{stats.stats.total_restaurants}</p><p className="text-[11px] text-emerald-600">{stats.stats.open_restaurants ?? 0} open · {stats.stats.verified_restaurants ?? 0} verified</p></div>
            <div className="card p-4 text-center"><p className="text-xs font-bold text-ink-500">BRANCH LOCATIONS</p><p className="mt-1 text-2xl font-extrabold text-ink-900">{stats.stats.total_branches ?? branches.length}</p><p className="text-[11px] text-ink-500">Geo-indexed coordinates</p></div>
            <div className="card p-4 text-center"><p className="text-xs font-bold text-ink-500">MENU ITEMS</p><p className="mt-1 text-2xl font-extrabold text-ink-900">{stats.stats.total_menu_items}</p><p className="text-[11px] text-ink-500">Across {categories.length} categories</p></div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-6 lg:col-span-2">
              <h2 className="text-lg font-extrabold text-ink-900">7-Day Sales Revenue</h2>
              <div className="mt-6 flex h-56 items-end gap-3">
                {stats.daily_sales.map((d) => {
                  const pct = d.revenue > 0 ? Math.max(12, Math.round((d.revenue / maxSales) * 100)) : 4;
                  return (
                    <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="text-[10px] font-bold text-ink-500">{d.revenue > 0 ? formatCurrency(d.revenue) : 'Rs. 0'}</span>
                      <div className="relative flex h-40 w-full items-end overflow-hidden rounded-xl bg-gray-100">
                        <div className={`w-full rounded-xl transition-all duration-500 ${d.revenue > 0 ? 'bg-gradient-to-t from-brand-600 to-brand-400 shadow-sm' : 'bg-gray-200'}`} style={{ height: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] font-semibold text-ink-600">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card p-6">
              <h2 className="text-lg font-extrabold text-ink-900">Top Restaurants</h2>
              <div className="mt-4 space-y-2.5">
                {stats.top_restaurants.map((r, i) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-xs font-extrabold text-white">{i + 1}</span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-ink-900">{r.name}</p>
                        <p className="text-[10px] text-ink-500">{r.city || '—'} · {r.orders_count} orders</p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-extrabold text-emerald-700">{formatCurrency(r.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ORDERS MANAGEMENT */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {['All', ...ALL_STATUSES].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    statusFilter === s ? 'bg-ink-900 text-white' : 'border border-gray-200 bg-white text-ink-700 hover:bg-gray-50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order ID or customer name..."
                className="input-field !pl-9 !py-2 text-xs"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="card p-12 text-center text-sm font-semibold text-ink-500">No orders match this filter.</div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((o) => {
                const st = ORDER_STATUS_STYLE[o.status] || ORDER_STATUS_STYLE.Pending;
                const expanded = expandedOrderId === o.id;
                const nextAction = NEXT_STATUS_ACTION[o.status];
                const isBusy = busyOrderId === o.id;

                return (
                  <div key={o.id} className="card overflow-hidden">
                    <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-brand-600">{o.order_number}</span>
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.bg} ${st.text}`}>
                            {o.status}
                          </span>
                          <span className="text-[11px] text-ink-400">{formatDateTime(o.created_at)}</span>
                        </div>
                        <p className="mt-1 text-sm font-extrabold text-ink-900">
                          {o.restaurant_name}
                          {o.branch_snapshot?.branch_name ? <span className="font-semibold text-ink-500"> · {o.branch_snapshot.branch_name}</span> : null}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-3 text-xs text-ink-600">
                          <span className="font-bold text-ink-800">{o.customer_name}</span>
                          <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3 text-gray-400" /> {o.customer_email}</span>
                          {o.customer_phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3 text-gray-400" /> {o.customer_phone}</span>}
                        </div>
                        {o.rejection_reason && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">Rejection Reason: {o.rejection_reason}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="mr-2 text-right">
                          <p className="text-base font-extrabold text-ink-900">{formatCurrency(o.total_amount)}</p>
                          <p className="text-[11px] font-semibold text-ink-500">{o.item_count} items · {o.payment_method} ({o.payment_status})</p>
                        </div>

                        {o.status === 'Pending' && (
                          <>
                            <button
                              disabled={isBusy}
                              onClick={() => handleApproveOrder(o.id)}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button
                              disabled={isBusy}
                              onClick={() => setRejectModal({ id: o.id, orderNumber: o.order_number })}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        )}

                        {nextAction && (
                          <button
                            disabled={isBusy}
                            onClick={() => handleOrderStatus(o.id, nextAction.next)}
                            className="btn-primary !px-3.5 !py-2 text-xs"
                          >
                            {nextAction.label}
                          </button>
                        )}

                        <select
                          value={o.status}
                          disabled={isBusy}
                          onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                          className="rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-xs font-bold text-ink-900 outline-none focus:border-brand-500"
                        >
                          {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>

                        <button
                          onClick={() => setExpandedOrderId(expanded ? null : o.id)}
                          className="btn-secondary !px-3 !py-2 text-xs"
                        >
                          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          Details
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="grid gap-6 border-t border-gray-100 bg-gray-50/70 p-5 md:grid-cols-3">
                        <div className="md:col-span-2">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-ink-500">Ordered Items &amp; Customizations</h4>
                          <div className="mt-2 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
                            {(o.items || []).map((it) => (
                              <div key={it.id} className="flex items-start justify-between gap-3 p-3 text-xs">
                                <div>
                                  <p className="font-bold text-ink-900">{it.quantity}× {it.item_name_snapshot}</p>
                                  {(it.selected_customizations || []).length > 0 && (
                                    <p className="text-ink-500">Options: {it.selected_customizations!.map((c) => `${c.group_name}: ${c.option_name}`).join(', ')}</p>
                                  )}
                                  {it.special_instructions && <p className="text-brand-600">Note: {it.special_instructions}</p>}
                                </div>
                                <span className="shrink-0 font-extrabold text-ink-900">{formatCurrency(it.line_total)}</span>
                              </div>
                            ))}
                          </div>

                          <div className="mt-4">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-ink-500">Status History</h4>
                            <ul className="mt-2 space-y-1 text-xs text-ink-600">
                              {(o.status_history || []).map((h) => (
                                <li key={h.id}>
                                  <strong className="text-ink-900">{h.status}</strong> — {h.note}{' '}
                                  <span className="text-ink-400">({formatDateTime(h.created_at)})</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="rounded-xl border border-gray-200 bg-white p-4 text-xs">
                            <h4 className="font-extrabold uppercase tracking-wider text-ink-500">Delivery Address</h4>
                            <p className="mt-1 font-bold text-ink-900">{o.delivery_address_snapshot?.label}</p>
                            <p className="text-ink-700">{o.delivery_address_snapshot?.street_address}</p>
                            <p className="text-ink-500">
                              {[o.delivery_address_snapshot?.apartment, o.delivery_address_snapshot?.neighborhood, o.delivery_address_snapshot?.city].filter(Boolean).join(', ')}
                            </p>
                            {o.customer_notes && <p className="mt-2 text-brand-600">Customer Note: {o.customer_notes}</p>}
                          </div>

                          <div className="rounded-xl border border-gray-200 bg-white p-4 text-xs space-y-1.5">
                            <h4 className="font-extrabold uppercase tracking-wider text-ink-500">Pricing Breakdown</h4>
                            <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(o.subtotal)}</span></div>
                            <div className="flex justify-between"><span>Delivery fee</span><span>{formatCurrency(o.delivery_fee)}</span></div>
                            <div className="flex justify-between"><span>Service fee</span><span>{formatCurrency(o.service_fee)}</span></div>
                            {Number(o.tax_amount || 0) > 0 && <div className="flex justify-between"><span>Tax</span><span>{formatCurrency(o.tax_amount)}</span></div>}
                            {Number(o.discount_amount || 0) > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>− {formatCurrency(o.discount_amount)}</span></div>}
                            <div className="flex justify-between border-t border-gray-100 pt-1.5 text-sm font-extrabold"><span>Final Total</span><span>{formatCurrency(o.total_amount)}</span></div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* RESTAURANTS */}
      {tab === 'restaurants' && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-between">
            <h2 className="text-xl font-extrabold text-ink-900">Manage Restaurants ({restaurants.length})</h2>
            <button
              onClick={() => {
                setRestForm({
                  id: '', name: '', city: 'Karachi', category_id: categories[0]?.id || '', cuisine_type: '', description: '',
                  image_url: '/images/rest-bbq.jpg', delivery_time_min: 25, delivery_time_max: 40,
                  delivery_fee: 120, min_order_amount: 500, address: 'Karachi', phone: '', is_featured: false,
                  is_open: true, verification_status: 'unverified', source_url: '',
                });
                setShowRestForm(true);
              }}
              className="btn-primary !py-2 text-xs"
            >
              <Plus className="h-4 w-4" /> Add Restaurant
            </button>
          </div>

          {showRestForm && (
            <form onSubmit={handleSaveRestaurant} className="card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <input required placeholder="Restaurant Name" value={restForm.name} onChange={(e) => setRestForm({ ...restForm, name: e.target.value })} className="input-field" />
              <input required placeholder="City" value={restForm.city} onChange={(e) => setRestForm({ ...restForm, city: e.target.value })} className="input-field" />
              <input required placeholder="Cuisine Type" value={restForm.cuisine_type} onChange={(e) => setRestForm({ ...restForm, cuisine_type: e.target.value })} className="input-field" />
              <select value={restForm.category_id} onChange={(e) => setRestForm({ ...restForm, category_id: e.target.value })} className="input-field">
                <option value="">Select Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input required placeholder="Image URL" value={restForm.image_url} onChange={(e) => setRestForm({ ...restForm, image_url: e.target.value })} className="input-field" />
              <select value={restForm.verification_status} onChange={(e) => setRestForm({ ...restForm, verification_status: e.target.value as any })} className="input-field">
                <option value="verified">Verified</option>
                <option value="partial">Partially Verified</option>
                <option value="unverified">Unverified</option>
                <option value="demo">Demo</option>
              </select>
              <input placeholder="Source URL (optional)" value={restForm.source_url} onChange={(e) => setRestForm({ ...restForm, source_url: e.target.value })} className="input-field" />
              <input placeholder="Phone" value={restForm.phone} onChange={(e) => setRestForm({ ...restForm, phone: e.target.value })} className="input-field" />
              <input type="number" placeholder="Base Delivery Fee" value={restForm.delivery_fee} onChange={(e) => setRestForm({ ...restForm, delivery_fee: Number(e.target.value) })} className="input-field" />
              <div className="flex items-center gap-4 text-xs font-bold sm:col-span-2 lg:col-span-3">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={restForm.is_featured} onChange={(e) => setRestForm({ ...restForm, is_featured: e.target.checked })} /> Featured</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={restForm.is_open} onChange={(e) => setRestForm({ ...restForm, is_open: e.target.checked })} /> Open</label>
              </div>
              <textarea placeholder="Description" value={restForm.description} onChange={(e) => setRestForm({ ...restForm, description: e.target.value })} className="input-field sm:col-span-2 lg:col-span-3" rows={2} />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                <button type="submit" className="btn-primary !py-2">Save</button>
                <button type="button" onClick={() => setShowRestForm(false)} className="btn-secondary !py-2">Cancel</button>
              </div>
            </form>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => {
              const vb = r.verification_status ? VERIFICATION_BADGE[r.verification_status] : null;
              return (
                <div key={r.id} className="card overflow-hidden">
                  <img src={r.image_url} alt={r.name} className="h-32 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-extrabold text-ink-900">{r.name}</h3>
                        <p className="text-xs text-ink-500">{r.city} · {r.cuisine_type}</p>
                      </div>
                      {vb && <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${vb.className}`}>{vb.label}</span>}
                    </div>
                    <p className="mt-2 text-xs text-ink-600">{r.branches_count || 0} branches · {r.menu_count || 0} dishes</p>
                    <div className="mt-3 flex gap-2">
                      {r.verification_status !== 'verified' && (
                        <button onClick={() => handleVerifyRestaurant(r.id)} className="btn-secondary !border-emerald-200 !py-1.5 text-xs !text-emerald-700 hover:!bg-emerald-50">
                          <ShieldCheck className="h-3.5 w-3.5" /> Verify
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setRestForm({
                            id: r.id, name: r.name, city: r.city || 'Karachi', category_id: r.category_id || '',
                            cuisine_type: r.cuisine_type, description: r.description, image_url: r.image_url,
                            delivery_time_min: r.delivery_time_min, delivery_time_max: r.delivery_time_max,
                            delivery_fee: r.delivery_fee, min_order_amount: r.min_order_amount,
                            address: r.address, phone: r.phone || '', is_featured: r.is_featured, is_open: r.is_open,
                            verification_status: r.verification_status || 'unverified', source_url: r.source_url || '',
                          });
                          setShowRestForm(true);
                        }}
                        className="btn-secondary flex-1 !py-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button onClick={() => handleDeleteRestaurant(r.id)} className="btn-secondary !border-rose-200 !px-3 !py-1.5 text-xs !text-rose-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BRANCHES & COORDINATES */}
      {tab === 'branches' && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-between">
            <h2 className="text-xl font-extrabold text-ink-900">Branches &amp; Map Coordinates ({branches.length})</h2>
            <button
              onClick={() => {
                setBranchForm({
                  id: '', restaurant_id: restaurants[0]?.id || '', branch_name: '', street_address: '',
                  neighborhood: 'Clifton', city: 'Karachi', latitude: 24.8256, longitude: 67.0257, phone: '',
                  opening_hours: '12:00 PM – 12:00 AM', delivery_radius_km: 8, base_delivery_fee: 100,
                  per_km_fee: 20, min_order_amount: 400, is_primary: false, is_open: true, is_deliverable: true,
                  verification_status: 'unverified',
                });
                setShowBranchForm(true);
              }}
              className="btn-primary !py-2 text-xs"
            >
              <Plus className="h-4 w-4" /> Add Branch
            </button>
          </div>

          {showBranchForm && (
            <form onSubmit={handleSaveBranch} className="card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <select required value={branchForm.restaurant_id} onChange={(e) => setBranchForm({ ...branchForm, restaurant_id: e.target.value })} className="input-field">
                {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <input required placeholder="Branch Name" value={branchForm.branch_name} onChange={(e) => setBranchForm({ ...branchForm, branch_name: e.target.value })} className="input-field" />
              <input required placeholder="Neighborhood" value={branchForm.neighborhood} onChange={(e) => setBranchForm({ ...branchForm, neighborhood: e.target.value })} className="input-field" />
              <input required placeholder="Street Address" value={branchForm.street_address} onChange={(e) => setBranchForm({ ...branchForm, street_address: e.target.value })} className="input-field sm:col-span-2" />
              <input required placeholder="City" value={branchForm.city} onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} className="input-field" />
              <input required type="number" step="any" placeholder="Latitude" value={branchForm.latitude} onChange={(e) => setBranchForm({ ...branchForm, latitude: Number(e.target.value) })} className="input-field" />
              <input required type="number" step="any" placeholder="Longitude" value={branchForm.longitude} onChange={(e) => setBranchForm({ ...branchForm, longitude: Number(e.target.value) })} className="input-field" />
              <input required type="number" step="0.5" placeholder="Radius (KM)" value={branchForm.delivery_radius_km} onChange={(e) => setBranchForm({ ...branchForm, delivery_radius_km: Number(e.target.value) })} className="input-field" />
              <input placeholder="Phone" value={branchForm.phone} onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })} className="input-field" />
              <input placeholder="Opening Hours" value={branchForm.opening_hours} onChange={(e) => setBranchForm({ ...branchForm, opening_hours: e.target.value })} className="input-field sm:col-span-2" />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                <button type="submit" className="btn-primary !py-2">Save Branch</button>
                <button type="button" onClick={() => setShowBranchForm(false)} className="btn-secondary !py-2">Cancel</button>
              </div>
            </form>
          )}

          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-gray-100 bg-gray-50 font-bold uppercase text-ink-500">
                <tr><th className="px-4 py-3">Restaurant / Branch</th><th className="px-4 py-3">City / Area</th><th className="px-4 py-3">Coordinates</th><th className="px-4 py-3">Radius / Fee</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {branches.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3"><p className="font-extrabold text-ink-900">{b.restaurant_name}</p><p className="text-ink-500">{b.branch_name}</p></td>
                    <td className="px-4 py-3"><p className="font-semibold">{b.city}</p><p className="text-ink-500">{b.neighborhood}</p></td>
                    <td className="px-4 py-3 font-mono text-[11px]">{Number(b.latitude).toFixed(4)}, {Number(b.longitude).toFixed(4)}</td>
                    <td className="px-4 py-3">{b.delivery_radius_km} km · {formatCurrency(b.base_delivery_fee)} (+{b.per_km_fee}/km)</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 font-bold ${b.verification_status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{b.verification_status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DELIVERY ZONES */}
      {tab === 'zones' && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-between">
            <h2 className="text-xl font-extrabold text-ink-900">Delivery Zones ({zones.length})</h2>
            <button onClick={() => setShowZoneForm((v) => !v)} className="btn-primary !py-2 text-xs"><Plus className="h-4 w-4" /> Add / Update Zone</button>
          </div>
          {showZoneForm && (
            <form onSubmit={handleSaveZone} className="card grid gap-3 p-5 sm:grid-cols-3">
              <input required placeholder="City" value={zoneForm.city} onChange={(e) => setZoneForm({ ...zoneForm, city: e.target.value })} className="input-field" />
              <input required placeholder="Neighborhood" value={zoneForm.neighborhood} onChange={(e) => setZoneForm({ ...zoneForm, neighborhood: e.target.value })} className="input-field" />
              <input required type="number" placeholder="Surcharge (PKR)" value={zoneForm.surcharge} onChange={(e) => setZoneForm({ ...zoneForm, surcharge: Number(e.target.value) })} className="input-field" />
              <input required type="number" step="any" placeholder="Center Lat" value={zoneForm.center_lat} onChange={(e) => setZoneForm({ ...zoneForm, center_lat: Number(e.target.value) })} className="input-field" />
              <input required type="number" step="any" placeholder="Center Lng" value={zoneForm.center_lng} onChange={(e) => setZoneForm({ ...zoneForm, center_lng: Number(e.target.value) })} className="input-field" />
              <input required type="number" step="0.5" placeholder="Radius KM" value={zoneForm.radius_km} onChange={(e) => setZoneForm({ ...zoneForm, radius_km: Number(e.target.value) })} className="input-field" />
              <button type="submit" className="btn-primary sm:col-span-3 !py-2">Save Delivery Zone</button>
            </form>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {zones.map((z) => (
              <div key={z.id} className="card flex items-center justify-between p-4">
                <div><p className="font-extrabold text-ink-900">{z.neighborhood}</p><p className="text-xs text-ink-500">{z.city} · {z.radius_km} km · +{formatCurrency(z.surcharge)}</p></div>
                <button onClick={async () => { await apiRequest(`/admin/delivery-zones/${z.id}`, { method: 'DELETE' }); loadAll(true); }} className="text-rose-500 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MENU ITEMS */}
      {tab === 'menu' && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-between">
            <h2 className="text-xl font-extrabold text-ink-900">Menu Items ({menuItems.length})</h2>
            <button
              onClick={() => {
                setItemForm({
                  id: '', restaurant_id: restaurants[0]?.id || '', category_id: categories[0]?.id || '',
                  menu_section: 'Main Menu', name: '', description: '', price: 590, image_url: '/images/rest-bbq.jpg',
                  is_popular: false, is_vegetarian: false, is_spicy: false, is_available: true, is_verified: false, price_note: '',
                });
                setShowItemForm(true);
              }}
              className="btn-primary !py-2 text-xs"
            >
              <Plus className="h-4 w-4" /> Add Dish
            </button>
          </div>
          {showItemForm && (
            <form onSubmit={handleSaveItem} className="card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <select required value={itemForm.restaurant_id} onChange={(e) => setItemForm({ ...itemForm, restaurant_id: e.target.value })} className="input-field">
                {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <input required placeholder="Dish Name" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} className="input-field" />
              <input required placeholder="Menu Section (e.g. BBQ)" value={itemForm.menu_section} onChange={(e) => setItemForm({ ...itemForm, menu_section: e.target.value })} className="input-field" />
              <input required type="number" placeholder="Price (PKR)" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: Number(e.target.value) })} className="input-field" />
              <input required placeholder="Image URL" value={itemForm.image_url} onChange={(e) => setItemForm({ ...itemForm, image_url: e.target.value })} className="input-field" />
              <input placeholder="Price Source Note" value={itemForm.price_note} onChange={(e) => setItemForm({ ...itemForm, price_note: e.target.value })} className="input-field" />
              <div className="flex flex-wrap gap-3 text-xs font-bold sm:col-span-2 lg:col-span-3">
                <label><input type="checkbox" checked={itemForm.is_popular} onChange={(e) => setItemForm({ ...itemForm, is_popular: e.target.checked })} /> Popular</label>
                <label><input type="checkbox" checked={itemForm.is_available} onChange={(e) => setItemForm({ ...itemForm, is_available: e.target.checked })} /> Available</label>
                <label><input type="checkbox" checked={itemForm.is_verified} onChange={(e) => setItemForm({ ...itemForm, is_verified: e.target.checked })} /> Verified Price</label>
              </div>
              <textarea placeholder="Description" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} className="input-field sm:col-span-2 lg:col-span-3" rows={2} />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                <button type="submit" className="btn-primary !py-2">Save Dish</button>
                <button type="button" onClick={() => setShowItemForm(false)} className="btn-secondary !py-2">Cancel</button>
              </div>
            </form>
          )}
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-gray-100 bg-gray-50 font-bold uppercase text-ink-500"><tr><th className="px-4 py-3">Dish</th><th className="px-4 py-3">Restaurant</th><th className="px-4 py-3">Section</th><th className="px-4 py-3">Price</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {menuItems.map((fi) => (
                  <tr key={fi.id}>
                    <td className="flex items-center gap-2.5 px-4 py-2.5"><img src={fi.image_url} alt={fi.name} className="h-9 w-9 rounded-lg object-cover" /><span className="font-bold">{fi.name}</span></td>
                    <td className="px-4 py-2.5 text-ink-600">{fi.restaurant_name}</td>
                    <td className="px-4 py-2.5 text-ink-500">{fi.menu_section || 'Main'}</td>
                    <td className="px-4 py-2.5 font-extrabold">{formatCurrency(fi.price)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => { setItemForm({ id: fi.id, restaurant_id: fi.restaurant_id, category_id: fi.category_id || '', menu_section: fi.menu_section || 'Main Menu', name: fi.name, description: fi.description, price: fi.price, image_url: fi.image_url, is_popular: fi.is_popular, is_vegetarian: fi.is_vegetarian, is_spicy: fi.is_spicy, is_available: fi.is_available, is_verified: Boolean(fi.is_verified), price_note: fi.price_note || '' }); setShowItemForm(true); }} className="mr-2 p-1 text-ink-600 hover:text-brand-600"><Pencil className="h-4 w-4" /></button>
                      <button onClick={async () => { if (confirm('Delete dish?')) { await apiRequest(`/admin/food-items/${fi.id}`, { method: 'DELETE' }); loadAll(true); } }} className="p-1 text-rose-500"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-between">
            <h2 className="text-xl font-extrabold text-ink-900">Categories ({categories.length})</h2>
            <button onClick={() => { setCatForm({ id: '', name: '', icon: 'utensils', image_url: '', sort_order: categories.length + 1 }); setShowCatForm(true); }} className="btn-primary !py-2 text-xs"><Plus className="h-4 w-4" /> Add Category</button>
          </div>
          {showCatForm && (
            <form onSubmit={handleSaveCategory} className="card grid gap-3 p-5 sm:grid-cols-3">
              <input required placeholder="Name" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="input-field" />
              <input placeholder="Image URL" value={catForm.image_url} onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })} className="input-field" />
              <input type="number" placeholder="Order" value={catForm.sort_order} onChange={(e) => setCatForm({ ...catForm, sort_order: Number(e.target.value) })} className="input-field" />
              <button type="submit" className="btn-primary sm:col-span-3 !py-2">Save</button>
            </form>
          )}
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((c) => (
              <div key={c.id} className="card flex flex-col items-center p-3 text-center">
                <img src={c.image_url || '/images/rest-cafe.jpg'} alt={c.name} className="h-14 w-14 rounded-xl object-cover" />
                <p className="mt-2 text-xs font-extrabold">{c.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CSV IMPORT */}
      {tab === 'import' && (
        <div className="card mt-6 p-6">
          <h2 className="text-lg font-extrabold text-ink-900">Bulk Import Restaurants &amp; Branches (CSV)</h2>
          <p className="mt-1 text-xs text-ink-500">Imported rows are marked <code className="font-bold">unverified</code> until reviewed by an admin.</p>
          <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} rows={8} className="input-field mt-4 font-mono text-xs" />
          <button onClick={handleCsvImport} className="btn-primary mt-3"><Upload className="h-4 w-4" /> Import CSV</button>
          {csvResult && (
            <div className="mt-4 rounded-xl bg-gray-50 p-4 text-xs">
              <p className="font-bold text-emerald-700">Imported {csvResult.imported} branch(es).</p>
              {csvResult.errors.map((e, i) => <p key={i} className="text-rose-600">{e}</p>)}
            </div>
          )}
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-gray-100 bg-gray-50 font-bold uppercase text-ink-500"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Spent</th><th className="px-4 py-3">Status</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3"><p className="font-bold text-ink-900">{u.full_name}</p><p className="text-ink-500">{u.email}</p></td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 font-bold uppercase ${u.role === 'admin' ? 'bg-ink-900 text-white' : 'bg-gray-100 text-ink-700'}`}>{u.role}</span></td>
                  <td className="px-4 py-3 font-semibold">{u.orders_count || 0}</td>
                  <td className="px-4 py-3 font-extrabold">{formatCurrency(u.total_spent || 0)}</td>
                  <td className="px-4 py-3">{u.is_active ? 'Active' : 'Disabled'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* AUDIT LOG */}
      {tab === 'audit' && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-gray-100 bg-gray-50 font-bold uppercase text-ink-500"><tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Admin</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Details</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {auditLogs.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-ink-500">No admin actions recorded yet.</td></tr>
              ) : (
                auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-500">{formatDateTime(l.created_at)}</td>
                    <td className="px-4 py-3 font-bold">{l.admin_email}</td>
                    <td className="px-4 py-3"><span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[10px] font-bold text-brand-700">{l.action}</span></td>
                    <td className="px-4 py-3 text-ink-600">{JSON.stringify(l.details)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <form onSubmit={handleRejectOrder} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-pop-in">
            <h3 className="text-lg font-extrabold text-ink-900">Reject Order {rejectModal.orderNumber}</h3>
            <p className="mt-1 text-xs text-ink-500">
              The customer will immediately see this reason and receive an in-app notification.
            </p>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Item out of stock, outside delivery coverage, kitchen closing early..."
              className="input-field mt-4 resize-none"
            />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => { setRejectModal(null); setRejectReason(''); }} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={busyOrderId === rejectModal.id} className="inline-flex flex-1 items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700">
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
