'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Radio,
} from 'lucide-react';
import { apiRequest, createAdminStreamUrl } from '@/lib/api';
import type {
  AdminStats,
  Category,
  FoodItem,
  OrderListItem,
  OrderStatus,
  Restaurant,
  User,
} from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, formatDateTime, ORDER_STATUS_STYLE } from '@/lib/format';

type Tab = 'overview' | 'orders' | 'restaurants' | 'menu' | 'categories' | 'users';
const ALL_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [menuItems, setMenuItems] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [live, setLive] = useState(false);

  // Forms
  const [restForm, setRestForm] = useState({
    id: '',
    name: '',
    category_id: '',
    cuisine_type: '',
    description: '',
    image_url: '/images/rest-bbq.jpg',
    delivery_time_min: 20,
    delivery_time_max: 35,
    delivery_fee: 120,
    min_order_amount: 400,
    address: 'Main Boulevard',
    is_featured: false,
    is_open: true,
  });
  const [showRestForm, setShowRestForm] = useState(false);

  const [itemForm, setItemForm] = useState({
    id: '',
    restaurant_id: '',
    category_id: '',
    name: '',
    description: '',
    price: 590,
    image_url: '/images/rest-bbq.jpg',
    is_popular: false,
    is_vegetarian: false,
    is_spicy: false,
    is_available: true,
  });
  const [showItemForm, setShowItemForm] = useState(false);

  const [catForm, setCatForm] = useState({ id: '', name: '', icon: 'utensils', image_url: '', sort_order: 0 });
  const [showCatForm, setShowCatForm] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [sRes, oRes, rRes, mRes, cRes, uRes] = await Promise.all([
        apiRequest<AdminStats>('/admin/stats'),
        apiRequest<{ orders: OrderListItem[] }>('/admin/orders'),
        apiRequest<{ restaurants: Restaurant[] }>('/admin/restaurants'),
        apiRequest<{ items: FoodItem[] }>('/admin/food-items'),
        apiRequest<{ categories: Category[] }>('/admin/categories'),
        apiRequest<{ users: User[] }>('/admin/users'),
      ]);
      setStats(sRes);
      setOrders(oRes.orders);
      setRestaurants(rRes.restaurants);
      setMenuItems(mRes.items);
      setCategories(cRes.categories);
      setUsers(uRes.users);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    loadAll();

    // Live SSE stream + reliable polling fallback for serverless hosts (Vercel)
    const poll = setInterval(loadAll, 15000);
    const es = new EventSource(createAdminStreamUrl());
    es.onopen = () => setLive(true);
    es.addEventListener('new_order', () => {
      showToast('New customer order received!', 'info');
      loadAll();
    });
    es.addEventListener('order_update', () => loadAll());
    es.onerror = () => setLive(false);
    return () => {
      clearInterval(poll);
      es.close();
    };
  }, [user, loadAll, showToast]);

  if (authLoading) return <div className="py-20 text-center text-sm text-ink-500">Verifying admin access...</div>;

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-ink-900">Protected Admin Area</h1>
        <p className="mt-2 text-sm text-ink-500">
          This dashboard requires an authenticated administrator account.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Sign in as Admin
        </Link>
      </div>
    );
  }

  const filteredOrders = statusFilter === 'All' ? orders : orders.filter((o) => o.status === statusFilter);
  const maxSales = Math.max(1, ...(stats?.daily_sales.map((d) => d.revenue) || [1]));

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Order marked ${status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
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
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save restaurant.', 'error');
    }
  };

  const handleDeleteRestaurant = async (id: string) => {
    if (!confirm('Delete this restaurant and its menu items?')) return;
    try {
      await apiRequest(`/admin/restaurants/${id}`, { method: 'DELETE' });
      showToast('Restaurant deleted.', 'info');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot delete restaurant with active orders.', 'error');
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...itemForm,
        category_id: itemForm.category_id || null,
        price: Number(itemForm.price),
      };
      if (itemForm.id) {
        await apiRequest(`/admin/food-items/${itemForm.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Food item updated!', 'success');
      } else {
        await apiRequest('/admin/food-items', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Food item added!', 'success');
      }
      setShowItemForm(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save food item.', 'error');
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Delete this food item?')) return;
    await apiRequest(`/admin/food-items/${id}`, { method: 'DELETE' });
    showToast('Food item deleted.', 'info');
    loadAll();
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
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save category.', 'error');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    await apiRequest(`/admin/categories/${id}`, { method: 'DELETE' });
    showToast('Category deleted.', 'info');
    loadAll();
  };

  const handleToggleUserActive = async (u: User) => {
    try {
      await apiRequest(`/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      showToast(`User ${u.is_active ? 'deactivated' : 'reactivated'}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ClipboardList },
    { id: 'restaurants', label: 'Restaurants', icon: Store },
    { id: 'menu', label: 'Menu Items', icon: UtensilsCrossed },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'users', label: 'Users', icon: Users },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-ink-950 p-6 text-white shadow-card">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3 py-0.5 text-xs font-bold text-brand-300">
            <Radio className={`h-3 w-3 ${live ? 'animate-pulse text-emerald-400' : 'text-gray-400'}`} />
            {live ? 'Live Order Stream Connected' : 'Admin Console'}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">FOODIE EXPRESS Control Center</h1>
          <p className="mt-0.5 text-xs text-gray-400">Signed in as {user.email}</p>
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-white/10 p-1.5">
          {navItems.map((n) => {
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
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
              { label: 'Total Revenue', value: formatCurrency(stats.stats.total_revenue), sub: `${formatCurrency(stats.stats.today_revenue)} today`, icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
              { label: 'Total Orders', value: stats.stats.total_orders, sub: `${stats.stats.active_orders} active right now`, icon: ShoppingBag, color: 'text-brand-600 bg-brand-50' },
              { label: 'Partner Kitchens', value: stats.stats.total_restaurants, sub: `${stats.stats.total_menu_items} menu dishes`, icon: Store, color: 'text-violet-600 bg-violet-50' },
              { label: 'Customers', value: stats.stats.total_customers, sub: `${stats.stats.delivered_orders} completed deliveries`, icon: TrendingUp, color: 'text-sky-600 bg-sky-50' },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">{k.label}</span>
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${k.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-ink-900">{k.value}</p>
                  <p className="mt-1 text-xs text-ink-500">{k.sub}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* 7-day sales chart */}
            <div className="card p-6 lg:col-span-2">
              <h2 className="text-lg font-extrabold text-ink-900">7-Day Sales Revenue</h2>
              <div className="mt-6 flex h-56 items-end gap-3">
                {stats.daily_sales.map((d) => {
                  const pct = d.revenue > 0 ? Math.max(12, Math.round((d.revenue / maxSales) * 100)) : 4;
                  return (
                    <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="text-[10px] font-bold text-ink-500">
                        {d.revenue > 0 ? formatCurrency(d.revenue) : 'Rs. 0'}
                      </span>
                      <div className="relative flex h-40 w-full items-end overflow-hidden rounded-xl bg-gray-100">
                        <div
                          className={`w-full rounded-xl transition-all duration-500 ${
                            d.revenue > 0
                              ? 'bg-gradient-to-t from-brand-600 to-brand-400 shadow-sm'
                              : 'bg-gray-200'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-ink-600">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Restaurants */}
            <div className="card p-6">
              <h2 className="text-lg font-extrabold text-ink-900">Top Restaurants</h2>
              <div className="mt-4 space-y-3">
                {stats.top_restaurants.map((r, i) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-xs font-extrabold text-white">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-ink-900">{r.name}</p>
                        <p className="text-[11px] text-ink-500">{r.orders_count} orders</p>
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

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {['All', ...ALL_STATUSES].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === s ? 'bg-ink-900 text-white' : 'bg-white border border-gray-200 text-ink-700 hover:bg-gray-50'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs font-bold uppercase text-ink-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((o) => {
                  const st = ORDER_STATUS_STYLE[o.status] || ORDER_STATUS_STYLE.Pending;
                  return (
                    <tr key={o.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3">
                        <Link href={`/orders/${o.id}`} className="font-extrabold text-brand-600 hover:underline">
                          {o.order_number}
                        </Link>
                        <p className="text-[11px] text-ink-400">{formatDateTime(o.created_at)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink-900">{o.customer_name}</p>
                        <p className="text-[11px] text-ink-500">{o.customer_email}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-ink-800">{o.restaurant_name}</td>
                      <td className="px-4 py-3 font-extrabold text-ink-900">{formatCurrency(o.total_amount)}</td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-bold">{o.payment_method}</span>
                        <p className="text-ink-500">{o.payment_status}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.bg} ${st.text}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-bold text-ink-900 outline-none focus:border-brand-500"
                        >
                          {ALL_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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
                  id: '', name: '', category_id: categories[0]?.id || '', cuisine_type: '', description: '',
                  image_url: '/images/rest-bbq.jpg', delivery_time_min: 20, delivery_time_max: 35,
                  delivery_fee: 120, min_order_amount: 400, address: 'Main Boulevard', is_featured: false, is_open: true,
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
              <input required placeholder="Cuisine Type" value={restForm.cuisine_type} onChange={(e) => setRestForm({ ...restForm, cuisine_type: e.target.value })} className="input-field" />
              <select value={restForm.category_id} onChange={(e) => setRestForm({ ...restForm, category_id: e.target.value })} className="input-field">
                <option value="">Select Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input required placeholder="Image URL" value={restForm.image_url} onChange={(e) => setRestForm({ ...restForm, image_url: e.target.value })} className="input-field" />
              <input type="number" placeholder="Delivery Fee" value={restForm.delivery_fee} onChange={(e) => setRestForm({ ...restForm, delivery_fee: Number(e.target.value) })} className="input-field" />
              <input type="number" placeholder="Min Order" value={restForm.min_order_amount} onChange={(e) => setRestForm({ ...restForm, min_order_amount: Number(e.target.value) })} className="input-field" />
              <input placeholder="Address" value={restForm.address} onChange={(e) => setRestForm({ ...restForm, address: e.target.value })} className="input-field sm:col-span-2" />
              <div className="flex items-center gap-4 text-xs font-bold">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={restForm.is_featured} onChange={(e) => setRestForm({ ...restForm, is_featured: e.target.checked })} /> Featured</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={restForm.is_open} onChange={(e) => setRestForm({ ...restForm, is_open: e.target.checked })} /> Open</label>
              </div>
              <textarea placeholder="Description" value={restForm.description} onChange={(e) => setRestForm({ ...restForm, description: e.target.value })} className="input-field sm:col-span-2 lg:col-span-3" rows={2} />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                <button type="submit" className="btn-primary !py-2">Save Restaurant</button>
                <button type="button" onClick={() => setShowRestForm(false)} className="btn-secondary !py-2">Cancel</button>
              </div>
            </form>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => (
              <div key={r.id} className="card overflow-hidden">
                <img src={r.image_url} alt={r.name} className="h-36 w-full object-cover" />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-extrabold text-ink-900">{r.name}</h3>
                      <p className="text-xs text-ink-500">{r.cuisine_type}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.is_open ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {r.is_open ? 'Open' : 'Closed'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-ink-600">{r.menu_count || 0} dishes · Fee {formatCurrency(r.delivery_fee)}</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => {
                        setRestForm({
                          id: r.id, name: r.name, category_id: r.category_id || '', cuisine_type: r.cuisine_type,
                          description: r.description, image_url: r.image_url, delivery_time_min: r.delivery_time_min,
                          delivery_time_max: r.delivery_time_max, delivery_fee: r.delivery_fee,
                          min_order_amount: r.min_order_amount, address: r.address, is_featured: r.is_featured, is_open: r.is_open,
                        });
                        setShowRestForm(true);
                      }}
                      className="btn-secondary flex-1 !py-1.5 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button onClick={() => handleDeleteRestaurant(r.id)} className="btn-secondary !border-rose-200 !px-3 !py-1.5 text-xs !text-rose-600 hover:!bg-rose-50">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MENU ITEMS */}
      {tab === 'menu' && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-between">
            <h2 className="text-xl font-extrabold text-ink-900">Manage Food Items ({menuItems.length})</h2>
            <button
              onClick={() => {
                setItemForm({
                  id: '', restaurant_id: restaurants[0]?.id || '', category_id: categories[0]?.id || '',
                  name: '', description: '', price: 590, image_url: '/images/rest-cafe.jpg',
                  is_popular: false, is_vegetarian: false, is_spicy: false, is_available: true,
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
                <option value="">Select Restaurant</option>
                {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <input required placeholder="Dish Name" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} className="input-field" />
              <input required type="number" step="0.01" placeholder="Price (Rs.)" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: Number(e.target.value) })} className="input-field" />
              <input required placeholder="Image URL" value={itemForm.image_url} onChange={(e) => setItemForm({ ...itemForm, image_url: e.target.value })} className="input-field" />
              <select value={itemForm.category_id} onChange={(e) => setItemForm({ ...itemForm, category_id: e.target.value })} className="input-field">
                <option value="">Category (Optional)</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                <label className="flex items-center gap-1"><input type="checkbox" checked={itemForm.is_popular} onChange={(e) => setItemForm({ ...itemForm, is_popular: e.target.checked })} /> Popular</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={itemForm.is_vegetarian} onChange={(e) => setItemForm({ ...itemForm, is_vegetarian: e.target.checked })} /> Veg</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={itemForm.is_spicy} onChange={(e) => setItemForm({ ...itemForm, is_spicy: e.target.checked })} /> Spicy</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={itemForm.is_available} onChange={(e) => setItemForm({ ...itemForm, is_available: e.target.checked })} /> Available</label>
              </div>
              <textarea placeholder="Description" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} className="input-field sm:col-span-2 lg:col-span-3" rows={2} />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                <button type="submit" className="btn-primary !py-2">Save Dish</button>
                <button type="button" onClick={() => setShowItemForm(false)} className="btn-secondary !py-2">Cancel</button>
              </div>
            </form>
          )}

          <div className="card overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs font-bold uppercase text-ink-500">
                <tr>
                  <th className="px-4 py-3">Dish</th>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {menuItems.map((fi) => (
                  <tr key={fi.id}>
                    <td className="flex items-center gap-3 px-4 py-3">
                      <img src={fi.image_url} alt={fi.name} className="h-10 w-10 rounded-lg object-cover" />
                      <span className="font-bold text-ink-900">{fi.name}</span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-ink-600">{fi.restaurant_name}</td>
                    <td className="px-4 py-3 font-extrabold text-ink-900">{formatCurrency(fi.price)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${fi.is_available ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                        {fi.is_available ? 'Available' : 'Sold out'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setItemForm({
                            id: fi.id, restaurant_id: fi.restaurant_id, category_id: fi.category_id || '',
                            name: fi.name, description: fi.description, price: fi.price, image_url: fi.image_url,
                            is_popular: fi.is_popular, is_vegetarian: fi.is_vegetarian, is_spicy: fi.is_spicy, is_available: fi.is_available,
                          });
                          setShowItemForm(true);
                        }}
                        className="mr-2 rounded-lg p-1.5 text-ink-600 hover:bg-gray-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDeleteItem(fi.id)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50">
                        <Trash2 className="h-4 w-4" />
                      </button>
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
            <button
              onClick={() => { setCatForm({ id: '', name: '', icon: 'utensils', image_url: '', sort_order: categories.length + 1 }); setShowCatForm(true); }}
              className="btn-primary !py-2 text-xs"
            >
              <Plus className="h-4 w-4" /> Add Category
            </button>
          </div>
          {showCatForm && (
            <form onSubmit={handleSaveCategory} className="card grid gap-3 p-5 sm:grid-cols-3">
              <input required placeholder="Category Name" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="input-field" />
              <input placeholder="Image URL" value={catForm.image_url} onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })} className="input-field" />
              <input type="number" placeholder="Sort Order" value={catForm.sort_order} onChange={(e) => setCatForm({ ...catForm, sort_order: Number(e.target.value) })} className="input-field" />
              <div className="flex gap-2 sm:col-span-3">
                <button type="submit" className="btn-primary !py-2">Save</button>
                <button type="button" onClick={() => setShowCatForm(false)} className="btn-secondary !py-2">Cancel</button>
              </div>
            </form>
          )}
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => (
              <div key={c.id} className="card flex flex-col items-center p-4 text-center">
                <img src={c.image_url || '/images/rest-cafe.jpg'} alt={c.name} className="h-16 w-16 rounded-2xl object-cover" />
                <p className="mt-2 font-extrabold text-ink-900">{c.name}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => { setCatForm({ id: c.id, name: c.name, icon: c.icon, image_url: c.image_url, sort_order: c.sort_order }); setShowCatForm(true); }}
                    className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-bold hover:bg-gray-200"
                  >
                    Edit
                  </button>
                  <button onClick={() => handleDeleteCategory(c.id)} className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs font-bold uppercase text-ink-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Spent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-ink-900">{u.full_name}</p>
                    <p className="text-xs text-ink-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${u.role === 'admin' ? 'bg-ink-900 text-white' : 'bg-gray-100 text-ink-700'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{u.orders_count || 0}</td>
                  <td className="px-4 py-3 font-extrabold">{formatCurrency(u.total_spent || 0)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {u.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== user.id && (
                      <button
                        onClick={() => handleToggleUserActive(u)}
                        className="rounded-lg border border-gray-200 px-3 py-1 text-xs font-bold hover:bg-gray-100"
                      >
                        {u.is_active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
