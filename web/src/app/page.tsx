'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Sparkles,
  ArrowRight,
  Flame,
  Tag,
  Plus,
  Crosshair,
  Loader2,
  Bike,
  Star,
  Zap,
  ShieldCheck,
  MapPin,
  Smartphone,
  Heart,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { Category, FoodItem, Restaurant } from '@/lib/types';
import { RestaurantCard } from '@/components/RestaurantCard';
import { FoodItemModal } from '@/components/FoodItemModal';
import { useLocation } from '@/context/LocationContext';
import { formatCurrency } from '@/lib/format';

const VOUCHERS = [
  { code: 'FOODIE10', title: '10% OFF', subtitle: 'On all partner orders', bg: 'from-brand-500 to-rose-600' },
  { code: 'WELCOME200', title: 'Rs. 200 OFF', subtitle: 'First order special', bg: 'from-ink-900 to-ink-800' },
  { code: 'EXPRESS50', title: 'Rs. 50 OFF', subtitle: 'Fast delivery saver', bg: 'from-violet-600 to-indigo-700' },
  { code: 'FREE3500', title: 'FREE Delivery', subtitle: 'Orders Rs. 3,500+', bg: 'from-emerald-600 to-teal-700' },
];

const MOODS = [
  { label: 'Desi Night', slug: 'pakistani', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  { label: 'Quick Bite', slug: 'burgers', color: 'bg-rose-50 text-rose-800 border-rose-200' },
  { label: 'Smoky BBQ', slug: 'bbq-grill', color: 'bg-orange-50 text-orange-800 border-orange-200' },
  { label: 'Sweet Tooth', slug: 'desserts', color: 'bg-pink-50 text-pink-800 border-pink-200' },
  { label: 'Chai & Cafe', slug: 'cafe', color: 'bg-sky-50 text-sky-800 border-sky-200' },
];

export default function HomePage() {
  const router = useRouter();
  const { location, radiusKm, detecting, setPickerOpen, setRadiusKm, detectLocation } = useLocation();

  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [popularItems, setPopularItems] = useState<FoodItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [quickFilter, setQuickFilter] = useState<'all' | 'partners' | 'top' | 'near'>('all');
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [closestDistanceKm, setClosestDistanceKm] = useState<number | null>(null);
  const [osmCount, setOsmCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories', { auth: false })
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setError('');
        const qs = new URLSearchParams({ include_menu: 'true' });
        if (location.lat != null && location.lng != null) {
          qs.set('lat', String(location.lat));
          qs.set('lng', String(location.lng));
          if (radiusKm) qs.set('radius_km', String(radiusKm));
          qs.set('sort', 'nearest');
        } else if (location.city) {
          qs.set('city', location.city);
        }
        const iqs = new URLSearchParams({ popular: 'true' });
        if (location.city && location.source !== 'gps') iqs.set('city', location.city);

        const [restRes, itemRes] = await Promise.all([
          apiRequest<{ restaurants: Restaurant[]; closest_distance_km?: number | null; osm_count?: number }>(
            `/restaurants?${qs.toString()}`,
            { auth: false }
          ),
          apiRequest<{ items: FoodItem[] }>(`/food-items?${iqs.toString()}`, { auth: false }),
        ]);
        if (!active) return;
        const list = restRes.restaurants || [];
        setRestaurants(list);
        setOsmCount(restRes.osm_count || 0);
        setClosestDistanceKm(restRes.closest_distance_km ?? null);
        if (location.lat != null && location.lng != null) {
          const matchedRestIds = new Set(list.filter((r) => r.source !== 'osm_live').map((r) => r.id));
          setPopularItems((itemRes.items || []).filter((it) => matchedRestIds.has(it.restaurant_id)).slice(0, 8));
        } else {
          setPopularItems((itemRes.items || []).slice(0, 8));
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load restaurants.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [location.city, location.lat, location.lng, location.source, radiusKm]);

  const filteredRestaurants = restaurants.filter((r) => {
    if (selectedCategory !== 'all' && r.category_slug !== selectedCategory) return false;
    if (quickFilter === 'partners' && r.source === 'osm_live') return false;
    if (quickFilter === 'top' && !(Number(r.rating) >= 4 || r.is_featured)) return false;
    if (quickFilter === 'near' && r.distance_km != null && r.distance_km > 3) return false;
    return true;
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/restaurants?search=${encodeURIComponent(q)}` : '/restaurants');
  };

  return (
    <div className="w-full overflow-x-hidden pb-6">
      {/* FOODPANDA-STYLE COMPACT PINK APP HEADER & SEARCH */}
      <section className="bg-brand-500 px-3 pb-4 pt-2 text-white md:bg-gradient-to-br md:from-brand-500 md:via-brand-600 md:to-ink-900 md:px-6 md:py-10">
        <div className="mx-auto max-w-7xl">
          {/* Desktop Headline (Hidden on Mobile so app opens straight to search + food!) */}
          <div className="mb-5 hidden items-end justify-between gap-6 md:flex">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" /> Foodie Express · Live across Pakistan
              </span>
              <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">
                Craving something delicious?
              </h1>
              <p className="mt-2 max-w-xl text-sm text-brand-100">
                Order from nearby partner kitchens or discover real restaurants anywhere in Pakistan — fast, clean, and built by <strong className="text-white">Aseem Raheem</strong>.
              </p>
            </div>
            <Link
              href="/download"
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-white/15 px-4 py-3 text-xs font-extrabold text-white backdrop-blur transition hover:bg-white/25"
            >
              <Smartphone className="h-4 w-4" /> Get Mobile App
            </Link>
          </div>

          {/* Search Pill Bar */}
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="flex h-11 flex-1 items-center gap-2.5 rounded-full bg-white px-4 shadow-md md:h-12">
              <Search className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search restaurants or dishes..."
                className="w-full min-w-0 bg-transparent text-sm font-medium text-ink-900 placeholder:text-gray-400 outline-none"
              />
            </div>
            <button
              type="button"
              onClick={detectLocation}
              disabled={detecting}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white/20 px-3.5 text-xs font-extrabold text-white backdrop-blur transition hover:bg-white/30 md:h-12 md:px-4"
              title="Detect GPS location"
            >
              {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
              <span className="hidden sm:inline">{detecting ? 'Locating' : 'GPS'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* QUICK SERVICE TILES (Foodpanda-inspired with Foodie Express's own unique tools) */}
      <section className="mx-auto max-w-7xl px-3 pt-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              setQuickFilter('all');
              setSelectedCategory('all');
            }}
            className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition ${
              quickFilter === 'all'
                ? 'border-brand-500 bg-white shadow-soft ring-1 ring-brand-500/20'
                : 'border-gray-200/70 bg-white hover:border-brand-300'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-ink-900">Food Delivery</p>
              <p className="truncate text-[11px] font-medium text-ink-500">All nearby kitchens</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
              <Bike className="h-5 w-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickFilter('near');
              if (location.lat != null) setRadiusKm(3);
            }}
            className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition ${
              quickFilter === 'near'
                ? 'border-brand-500 bg-white shadow-soft ring-1 ring-brand-500/20'
                : 'border-gray-200/70 bg-white hover:border-brand-300'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-ink-900">Near Me ≤3km</p>
              <p className="truncate text-[11px] font-medium text-ink-500">Fastest local radius</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Zap className="h-5 w-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setQuickFilter('partners')}
            className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition ${
              quickFilter === 'partners'
                ? 'border-brand-500 bg-white shadow-soft ring-1 ring-brand-500/20'
                : 'border-gray-200/70 bg-white hover:border-brand-300'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-ink-900">Order Online</p>
              <p className="truncate text-[11px] font-medium text-ink-500">Full partner menus</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setQuickFilter('top')}
            className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition ${
              quickFilter === 'top'
                ? 'border-brand-500 bg-white shadow-soft ring-1 ring-brand-500/20'
                : 'border-gray-200/70 bg-white hover:border-brand-300'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-ink-900">Top Picks</p>
              <p className="truncate text-[11px] font-medium text-ink-500">Featured &amp; popular</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Star className="h-5 w-5" />
            </div>
          </button>
        </div>
      </section>

      {/* CUISINES / CATEGORIES CAROUSEL */}
      <section className="mx-auto max-w-7xl px-3 pt-5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-ink-900 sm:text-lg">Cuisines</h2>
          <Link href="/restaurants" className="text-xs font-bold text-brand-500 hover:underline">
            See all
          </Link>
        </div>
        <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className="flex w-[70px] shrink-0 flex-col items-center gap-1.5"
          >
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition ${
                selectedCategory === 'all'
                  ? 'border-brand-500 bg-brand-500 text-white shadow-pink'
                  : 'border-gray-200 bg-white text-brand-500'
              }`}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="truncate text-[11px] font-bold text-ink-800">All</span>
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(active ? 'all' : cat.slug)}
                className="flex w-[70px] shrink-0 flex-col items-center gap-1.5"
              >
                <div
                  className={`h-14 w-14 overflow-hidden rounded-2xl border-2 bg-white transition ${
                    active ? 'border-brand-500 shadow-pink' : 'border-transparent shadow-soft'
                  }`}
                >
                  <img
                    src={cat.image_url || '/images/rest-cafe.jpg'}
                    alt={cat.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <span className={`max-w-[68px] truncate text-[11px] font-bold ${active ? 'text-brand-600' : 'text-ink-700'}`}>
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* UNIQUE FEATURE: VOUCHERS & DEALS CAROUSEL */}
      <section className="mx-auto max-w-7xl px-3 pt-5 sm:px-6 lg:px-8">
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
          {VOUCHERS.map((v) => (
            <div
              key={v.code}
              className={`flex min-w-[215px] shrink-0 items-center justify-between rounded-2xl bg-gradient-to-r ${v.bg} px-4 py-3.5 text-white shadow-soft sm:min-w-[250px]`}
            >
              <div>
                <p className="text-lg font-extrabold leading-none">{v.title}</p>
                <p className="mt-1 text-[11px] text-white/85">{v.subtitle}</p>
                <span className="mt-2 inline-block rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-extrabold tracking-wide">
                  {v.code}
                </span>
              </div>
              <Tag className="h-8 w-8 shrink-0 opacity-30" />
            </div>
          ))}
        </div>
      </section>

      {/* UNIQUE FOODIE EXPRESS FEATURE: FOOD MOODS */}
      <section className="mx-auto max-w-7xl px-3 pt-5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-brand-500" />
          <h2 className="text-sm font-extrabold text-ink-900">Quick Food Moods</h2>
        </div>
        <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-1">
          {MOODS.map((m) => (
            <button
              key={m.slug}
              type="button"
              onClick={() => setSelectedCategory(selectedCategory === m.slug ? 'all' : m.slug)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === m.slug
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : m.color
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </section>

      {/* SMART DISTANCE RADIUS STRIP (Unique alternative to Foodpanda) */}
      <section className="mx-auto max-w-7xl px-3 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-bold text-ink-500">Radius:</span>
            {[3, 5, 10, 20, null].map((r) => (
              <button
                key={String(r)}
                type="button"
                onClick={() => setRadiusKm(r)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                  radiusKm === r
                    ? 'bg-ink-900 text-white'
                    : 'border border-gray-200 bg-white text-ink-700 hover:border-brand-300'
                }`}
              >
                {r ? `≤ ${r} km` : 'All'}
              </button>
            ))}
          </div>
          <Link
            href="/restaurants?view=map"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
          >
            <MapPin className="h-3.5 w-3.5" /> Open Map
          </Link>
        </div>
      </section>

      {/* RESTAURANTS FEED (No map dumped on homepage!) */}
      <section className="mx-auto max-w-7xl px-3 pt-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-extrabold tracking-tight text-ink-900 sm:text-2xl">
              {selectedCategory === 'all'
                ? location.city
                  ? `Restaurants near ${location.city}`
                  : 'Explore Restaurants'
                : `${categories.find((c) => c.slug === selectedCategory)?.name || ''} Near You`}
            </h2>
            <p className="mt-0.5 text-xs text-ink-500">
              {filteredRestaurants.length} places found
              {osmCount > 0 ? ` · includes ${osmCount} live OSM spots` : ''}
            </p>
          </div>
          {(selectedCategory !== 'all' || quickFilter !== 'all') && (
            <button
              onClick={() => {
                setSelectedCategory('all');
                setQuickFilter('all');
              }}
              className="shrink-0 text-xs font-bold text-brand-500 hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
                <div className="h-40 animate-pulse bg-gray-200" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-gray-200" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
            <p className="text-sm font-bold text-ink-900">
              No restaurants found within {radiusKm || 'selected'} km of {location.displayLabel}.
            </p>
            {closestDistanceKm != null && (
              <p className="mt-1 text-xs text-ink-500">
                Nearest branch is <strong>{closestDistanceKm.toFixed(1)} km</strong> away.
              </p>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button onClick={() => setRadiusKm(10)} className="btn-secondary !py-2 text-xs">
                Within 10 km
              </button>
              <button
                onClick={() => {
                  setRadiusKm(null);
                  setQuickFilter('all');
                  setSelectedCategory('all');
                }}
                className="btn-primary !py-2 text-xs"
              >
                Show All Nearest
              </button>
              <button onClick={() => setPickerOpen(true)} className="btn-secondary !py-2 text-xs">
                Change Location
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRestaurants.map((rest) => (
              <RestaurantCard
                key={rest.id}
                restaurant={rest}
                onOpenItem={(it, bId) => {
                  setSelectedBranchId(bId);
                  setSelectedItem(it);
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* TRENDING DISHES */}
      {popularItems.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-10 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-lg font-extrabold text-ink-900 sm:text-xl">
              <Flame className="h-5 w-5 text-brand-500" /> Popular Dishes
            </h2>
            <Link href="/restaurants" className="inline-flex items-center gap-1 text-xs font-bold text-brand-500">
              More <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
            {popularItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="w-[180px] shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-card sm:w-auto"
              >
                <div className="relative h-32 w-full overflow-hidden bg-gray-100 sm:h-36">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <p className="truncate text-[10px] font-bold uppercase text-brand-500">
                    {item.restaurant_name}
                  </p>
                  <h3 className="mt-0.5 truncate text-xs font-extrabold text-ink-900 sm:text-sm">
                    {item.name}
                  </h3>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-ink-900 sm:text-sm">
                      {formatCurrency(item.price)}
                    </span>
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500 text-white"
                      aria-label={`Add ${item.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* MOBILE APP DOWNLOAD BANNER */}
      <section className="mx-auto max-w-7xl px-3 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-ink-950 p-5 text-white shadow-card sm:flex-row sm:items-center sm:p-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-400">
              Built by Aseem Raheem
            </p>
            <h3 className="mt-1 text-lg font-extrabold sm:text-2xl">
              Install Foodie Express on your phone
            </h3>
            <p className="mt-1 text-xs text-gray-300">
              Get instant PWA install, Android APK workflow, or download the complete mobile app package.
            </p>
          </div>
          <Link
            href="/download"
            className="btn-primary w-full shrink-0 text-center sm:w-auto"
          >
            <Smartphone className="h-4 w-4" /> Download App
          </Link>
        </div>
      </section>

      {selectedItem && (
        <FoodItemModal
          item={selectedItem}
          branchId={selectedBranchId}
          onClose={() => {
            setSelectedItem(null);
            setSelectedBranchId(null);
          }}
        />
      )}
    </div>
  );
}
