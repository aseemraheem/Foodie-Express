'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  Star,
  Clock,
  Bike,
  MapPin,
  ArrowLeft,
  Plus,
  Flame,
  Leaf,
  ShoppingBag,
  ArrowRight,
  Phone,
  Search,
  ShieldCheck,
  ExternalLink,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { FoodItem, Restaurant, RestaurantBranch, Review } from '@/lib/types';
import { formatCurrency, formatDistance, formatDateTime, VERIFICATION_BADGE } from '@/lib/format';
import { FoodItemModal } from '@/components/FoodItemModal';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useLocation } from '@/context/LocationContext';

export default function RestaurantDetailPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { location } = useLocation();
  const { cart, addToCart, setDrawerOpen } = useCart();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [branches, setBranches] = useState<RestaurantBranch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [menu, setMenu] = useState<FoodItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<'all' | 'popular' | 'veg' | 'spicy'>('all');
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const qs = new URLSearchParams();
        if (location.lat != null && location.lng != null) {
          qs.set('lat', String(location.lat));
          qs.set('lng', String(location.lng));
        }
        const data = await apiRequest<{
          restaurant: Restaurant;
          branches: RestaurantBranch[];
          menu: FoodItem[];
          reviews: Review[];
        }>(`/restaurants/${params.id}${qs.toString() ? `?${qs.toString()}` : ''}`, { auth: false });
        if (!active) return;
        setRestaurant(data.restaurant);
        setBranches(data.branches || []);
        setMenu(data.menu || []);
        setReviews(data.reviews || []);

        const requestedBranch = searchParams.get('branch');
        const initialBranch =
          data.branches?.find((b) => b.id === requestedBranch) ||
          data.branches?.find((b) => b.is_primary) ||
          data.branches?.[0];
        if (initialBranch) setSelectedBranchId(initialBranch.id);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Restaurant not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [params.id, location.lat, location.lng, searchParams]);

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) || branches[0] || null,
    [branches, selectedBranchId]
  );

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menu.filter((item) => {
      if (filter === 'popular' && !item.is_popular) return false;
      if (filter === 'veg' && !item.is_vegetarian) return false;
      if (filter === 'spicy' && !item.is_spicy) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q) && !(item.menu_section || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [menu, filter, menuSearch]);

  const menuSections = useMemo(() => {
    const map = new Map<string, FoodItem[]>();
    for (const item of filteredMenu) {
      const sec = item.menu_section || 'Main Menu';
      if (!map.has(sec)) map.set(sec, []);
      map.get(sec)!.push(item);
    }
    return Array.from(map.entries());
  }, [filteredMenu]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-3xl bg-gray-200" />
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-gray-200" />)}
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-ink-900">Restaurant not found</h1>
        <p className="mt-2 text-sm text-ink-500">{error || 'This kitchen may have been removed.'}</p>
        <Link href="/restaurants" className="btn-primary mt-6"><ArrowLeft className="h-4 w-4" /> Back to Restaurants</Link>
      </div>
    );
  }

  const verBadge = restaurant.verification_status ? VERIFICATION_BADGE[restaurant.verification_status] : null;
  const hasReviews = Number(restaurant.review_count) > 0 && Number(restaurant.rating) > 0;
  const outsideRadius = activeBranch?.is_deliverable_here === false;
  const deliveryFee = activeBranch?.dynamic_delivery_fee ?? restaurant.delivery_fee;
  const etaMin = activeBranch?.eta_min ?? restaurant.delivery_time_min;
  const etaMax = activeBranch?.eta_max ?? restaurant.delivery_time_max;

  const handleQuickAdd = async (e: React.MouseEvent, item: FoodItem) => {
    e.stopPropagation();
    if (!user) {
      router.push('/login');
      return;
    }
    if ((item.customizations || []).length > 0) {
      setSelectedItem(item);
      return;
    }
    await addToCart(item.id, 1, '', { branch_id: activeBranch?.id || null });
  };

  return (
    <div className="pb-12">
      {/* Banner */}
      <div className="relative h-64 w-full bg-ink-950 sm:h-80">
        <img
          src={restaurant.cover_image_url || restaurant.image_url}
          alt={restaurant.name}
          className="h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/55 to-transparent" />

        <div className="absolute inset-x-0 top-4 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/restaurants"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-ink-900 shadow backdrop-blur hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Map
          </Link>
        </div>

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-4 pb-6 text-white sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {restaurant.category_name && (
              <span className="rounded-full bg-brand-500 px-3 py-0.5 text-xs font-bold">{restaurant.category_name}</span>
            )}
            {verBadge && (
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${verBadge.className}`}>
                <ShieldCheck className="h-3 w-3" /> {verBadge.label}
              </span>
            )}
            <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${(activeBranch?.is_open ?? restaurant.is_open) ? 'bg-emerald-500' : 'bg-rose-500'}`}>
              {(activeBranch?.is_open ?? restaurant.is_open) ? 'Open' : 'Closed'}
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{restaurant.name}</h1>
          <p className="mt-1 max-w-3xl text-sm text-gray-200">{restaurant.description}</p>

          <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-gray-100">
            <span className="inline-flex items-center gap-1">
              <Star className={`h-4 w-4 ${hasReviews ? 'fill-amber-400 text-amber-400' : 'text-gray-400'}`} />
              {hasReviews ? `${Number(restaurant.rating).toFixed(1)} (${restaurant.review_count} verified reviews)` : 'No verified reviews yet'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4 text-brand-400" />
              {etaMin}–{etaMax} min
            </span>
            <span className="inline-flex items-center gap-1">
              <Bike className="h-4 w-4 text-brand-400" />
              {formatCurrency(deliveryFee)} delivery
            </span>
            {activeBranch?.distance_km != null && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-brand-400" />
                {formatDistance(activeBranch.distance_km)} away
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="lg:col-span-2">
          {/* Branch Selector + Source Attribution */}
          {branches.length > 0 && (
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-600">
                  {branches.length > 1 ? `Select Branch (${branches.length})` : 'Branch Details'}
                </h2>
                {restaurant.source_url && (
                  <a
                    href={restaurant.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline"
                  >
                    Source info <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {branches.map((b) => {
                  const active = activeBranch?.id === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBranchId(b.id)}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        active ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/15' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-ink-900">{b.branch_name}</span>
                        {b.distance_km != null && (
                          <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[10px] font-bold text-white">
                            {formatDistance(b.distance_km)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-ink-600">{b.street_address}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-ink-500">
                        {b.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3 text-brand-500" /> {b.phone}</span>}
                        <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-brand-500" /> {b.opening_hours}</span>
                      </div>
                      <p className="mt-1 text-[10px] font-bold text-ink-400">
                        Delivery radius: {b.delivery_radius_km} km · Min {formatCurrency(b.min_order_amount)}
                      </p>
                    </button>
                  );
                })}
              </div>

              {outsideRadius && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  Your selected location is {formatDistance(activeBranch?.distance_km)} away — outside this branch&apos;s {activeBranch?.delivery_radius_km} km delivery zone.
                </div>
              )}
            </div>
          )}

          {/* Menu Search & Filters */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search dishes in this menu..."
                className="input-field !pl-10"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {([
                ['all', 'All'],
                ['popular', 'Popular'],
                ['veg', 'Veg'],
                ['spicy', 'Spicy'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    filter === key ? 'bg-ink-900 text-white' : 'bg-gray-100 text-ink-700 hover:bg-gray-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Categorized Menu Sections */}
          <div className="mt-6 space-y-8">
            {menuSections.length === 0 ? (
              <p className="py-10 text-center text-sm text-ink-500">No menu items match your filter.</p>
            ) : (
              menuSections.map(([sectionName, items]) => (
                <div key={sectionName}>
                  <h2 className="text-lg font-extrabold text-ink-900">{sectionName} ({items.length})</h2>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        className="group flex cursor-pointer gap-3.5 rounded-2xl border border-gray-100 bg-white p-3.5 shadow-soft transition hover:border-brand-200 hover:shadow-card"
                      >
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.is_popular && <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-600">Popular</span>}
                              {item.is_verified ? (
                                <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">Verified</span>
                              ) : item.price_note ? (
                                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">Guide</span>
                              ) : null}
                              {item.is_spicy && <Flame className="h-3.5 w-3.5 text-rose-500" />}
                              {item.is_vegetarian && <Leaf className="h-3.5 w-3.5 text-emerald-600" />}
                            </div>
                            <h3 className="mt-1 text-sm font-extrabold text-ink-900 group-hover:text-brand-600">{item.name}</h3>
                            <p className="mt-1 line-clamp-2 text-xs text-ink-500">{item.description}</p>
                            {(item.customizations || []).length > 0 && (
                              <p className="mt-1 text-[10px] font-bold text-brand-600">Customizable options available</p>
                            )}
                          </div>
                          <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-sm font-extrabold text-ink-900">{formatCurrency(item.price)}</span>
                            {item.original_price && item.original_price > item.price && (
                              <span className="text-xs text-gray-400 line-through">{formatCurrency(item.original_price)}</span>
                            )}
                          </div>
                        </div>

                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                          <img src={item.image_url} alt={item.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                          {item.is_available && restaurant.is_open ? (
                            <button
                              onClick={(e) => handleQuickAdd(e, item)}
                              className="absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-md transition hover:bg-brand-500 hover:text-white"
                              aria-label={`Add ${item.name}`}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-[10px] font-bold text-white">Sold Out</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Verified Reviews */}
          <div className="card mt-10 p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink-900">
              <MessageSquare className="h-5 w-5 text-brand-500" /> Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-ink-500">
                No verified customer reviews yet. Order from this kitchen to leave the first review!
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {reviews.map((rv) => (
                  <div key={rv.id} className="rounded-xl bg-gray-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-ink-900">{rv.customer_name}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {rv.rating}/5
                      </span>
                    </div>
                    {rv.comment && <p className="mt-1 text-xs text-ink-600">{rv.comment}</p>}
                    <p className="mt-1 text-[10px] text-ink-400">{formatDateTime(rv.created_at)} · Verified Purchase</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Basket Sidebar */}
        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-ink-900">
                <ShoppingBag className="h-5 w-5 text-brand-500" /> Your Order
              </h3>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-600">
                {cart.item_count} {cart.item_count === 1 ? 'item' : 'items'}
              </span>
            </div>

            {cart.items.length === 0 ? (
              <p className="py-10 text-center text-sm font-semibold text-ink-500">
                Tap any dish to customize and add it to your basket.
              </p>
            ) : (
              <>
                <p className="mt-2 text-xs font-medium text-ink-500">
                  From {cart.restaurant?.name}{cart.restaurant?.branch_name ? ` (${cart.restaurant.branch_name})` : ''}
                </p>
                <div className="mt-3 max-h-60 space-y-2.5 overflow-y-auto border-y border-gray-100 py-3">
                  {cart.items.map((ci) => (
                    <div key={ci.id} className="text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold text-ink-800">{ci.quantity}× {ci.name}</span>
                        <span className="shrink-0 font-bold text-ink-900">{formatCurrency(ci.line_total)}</span>
                      </div>
                      {(ci.selected_customizations || []).length > 0 && (
                        <p className="truncate text-[10px] text-ink-400">
                          {ci.selected_customizations!.map((c) => c.option_name).join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-ink-600"><span>Subtotal</span><span className="font-semibold">{formatCurrency(cart.summary.subtotal)}</span></div>
                  <div className="flex justify-between text-ink-600"><span>Delivery fee</span><span className="font-semibold">{cart.summary.delivery_fee === 0 ? 'Free' : formatCurrency(cart.summary.delivery_fee)}</span></div>
                  <div className="flex justify-between text-ink-600"><span>Service fee (5%)</span><span className="font-semibold">{formatCurrency(cart.summary.service_fee)}</span></div>
                  <div className="flex justify-between text-ink-600"><span>Est. Tax (5%)</span><span className="font-semibold">{formatCurrency(cart.summary.tax_amount)}</span></div>
                  <div className="flex justify-between border-t border-gray-100 pt-1.5 text-sm font-extrabold text-ink-900">
                    <span>Total</span><span>{formatCurrency(cart.summary.total_amount)}</span>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <Link href="/checkout" className="btn-primary w-full">Proceed to Checkout <ArrowRight className="h-4 w-4" /></Link>
                  <button onClick={() => setDrawerOpen(true)} className="btn-secondary w-full !py-2">Edit Basket</button>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {selectedItem && (
        <FoodItemModal
          item={selectedItem}
          branchId={activeBranch?.id || null}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
}
