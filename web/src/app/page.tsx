'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  Search,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
  Flame,
  Tag,
  Plus,
  MapPin,
  Crosshair,
  Map as MapIcon,
  Loader2,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { Category, FoodItem, Restaurant } from '@/lib/types';
import { RestaurantCard } from '@/components/RestaurantCard';
import { FoodItemModal } from '@/components/FoodItemModal';
import { useLocation } from '@/context/LocationContext';
import { formatCurrency } from '@/lib/format';

const RestaurantMap = dynamic(() => import('@/components/RestaurantMap'), { ssr: false });

export default function HomePage() {
  const router = useRouter();
  const { location, radiusKm, detecting, setPickerOpen, setRadiusKm, detectLocation } = useLocation();

  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [popularItems, setPopularItems] = useState<FoodItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [closestDistanceKm, setClosestDistanceKm] = useState<number | null>(null);
  const [osmCount, setOsmCount] = useState(0);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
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
          apiRequest<{ restaurants: Restaurant[]; closest_distance_km?: number | null; osm_count?: number }>(`/restaurants?${qs.toString()}`, { auth: false }),
          apiRequest<{ items: FoodItem[] }>(`/food-items?${iqs.toString()}`, { auth: false }),
        ]);
        if (!active) return;
        const list = restRes.restaurants || [];
        setRestaurants(list);
        setOsmCount(restRes.osm_count || 0);
        setClosestDistanceKm(restRes.closest_distance_km ?? null);
        // Only show popular items from cities matching the active GPS/search results when user chose a location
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

  const filteredRestaurants =
    selectedCategory === 'all'
      ? restaurants
      : restaurants.filter((r) => r.category_slug === selectedCategory);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/restaurants?search=${encodeURIComponent(q)}` : '/restaurants');
  };

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-ink-950 text-white">
        <img
          src="/images/hero-feast.jpg"
          alt="Fresh gourmet spread from Foodie Express"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/88 to-brand-900/35" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl animate-fade-up">
            {/* Prominent Location Banner */}
            <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/10 p-1.5 pr-3 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-pink transition hover:bg-brand-600"
              >
                <MapPin className="h-3.5 w-3.5" />
                {location.source === 'none' ? 'Set Delivery Location' : location.displayLabel}
              </button>
              <button
                type="button"
                onClick={detectLocation}
                disabled={detecting}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-brand-200 transition hover:bg-white/10 hover:text-white"
              >
                {detecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
                {detecting ? 'Detecting...' : 'Use GPS'}
              </button>
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Real kitchens near you, <span className="text-brand-400">delivered fast.</span>
            </h1>

            <p className="mt-4 text-base leading-relaxed text-gray-300 sm:text-lg">
              Live GPS food discovery across <strong>all of Pakistan</strong> — cities, towns, and local areas. See real nearby restaurants on the interactive map with exact distances, directions, and complete menus from onboarded partner kitchens.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-7 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="h-5 w-5 shrink-0 text-brand-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search any restaurant, biryani, BBQ, pizza, or city..."
                  className="w-full py-2.5 text-sm font-medium text-ink-900 placeholder:text-gray-400 outline-none"
                />
              </div>
              <button type="submit" className="btn-primary !rounded-xl !px-6 !py-3 whitespace-nowrap">
                Find Food <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Radius quick selector when coords are active */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-gray-400">Distance:</span>
              {[3, 5, 10, 20, null].map((r) => (
                <button
                  key={String(r)}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  className={`rounded-full px-3 py-1 font-bold transition ${
                    radiusKm === r
                      ? 'bg-brand-500 text-white'
                      : 'border border-white/20 bg-white/5 text-gray-200 hover:bg-white/15'
                  }`}
                >
                  {r ? `Within ${r} km` : 'Any Distance'}
                </button>
              ))}
            </div>

            {/* Trust Stats */}
            <div className="mt-7 flex flex-wrap gap-6 text-sm text-gray-300">
              <div className="flex items-center gap-2">
                <MapIcon className="h-4 w-4 text-brand-400" />
                <span><strong className="text-white">Interactive</strong> OSM Map</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-400" />
                <span><strong className="text-white">Dynamic</strong> Distance ETA</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span><strong className="text-white">Verified</strong> Branch Coords</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink-900">Explore Cuisines</h2>
            <p className="mt-1 text-sm text-ink-500">Tap a category to filter nearby restaurants</p>
          </div>
          <Link href="/restaurants" className="inline-flex items-center gap-1 text-sm font-bold text-brand-500 hover:text-brand-600">
            Full Map <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`group flex shrink-0 flex-col items-center gap-2 rounded-2xl border px-4 py-3 transition ${
              selectedCategory === 'all'
                ? 'border-brand-500 bg-brand-500 text-white shadow-pink'
                : 'border-gray-200 bg-white text-ink-800 hover:border-brand-300'
            }`}
          >
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${selectedCategory === 'all' ? 'bg-white/20' : 'bg-brand-50 text-brand-500'}`}>
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold">All Food</span>
          </button>

          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(active ? 'all' : cat.slug)}
                className={`group flex shrink-0 flex-col items-center gap-2 rounded-2xl border px-3 py-3 transition ${
                  active
                    ? 'border-brand-500 bg-brand-500 text-white shadow-pink'
                    : 'border-gray-200 bg-white text-ink-800 hover:border-brand-300'
                }`}
              >
                <div className="h-12 w-12 overflow-hidden rounded-xl bg-gray-100">
                  <img
                    src={cat.image_url || '/images/rest-cafe.jpg'}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
                  />
                </div>
                <span className="text-xs font-bold whitespace-nowrap">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE NEARBY MAP PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-ink-900">
              <MapIcon className="h-6 w-6 text-brand-500" />
              {location.city ? `Restaurants in ${location.city}` : 'Explore Restaurants on Map'}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              {location.source === 'none'
                ? 'Live across all of Pakistan. Tap "Use GPS" or pick any city/town for exact nearby restaurants.'
                : `${filteredRestaurants.length} restaurants found${radiusKm ? ` within ${radiusKm} km` : ''}${osmCount > 0 ? ` (${osmCount} live from OpenStreetMap)` : ''}`}
            </p>
          </div>
          <Link href="/restaurants" className="btn-secondary !py-2 text-xs">
            Open Split Map View <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 h-[380px] w-full">
          <RestaurantMap
            restaurants={filteredRestaurants}
            userLat={location.lat}
            userLng={location.lng}
            radiusKm={radiusKm}
            selectedRestaurantId={highlightedId}
            onSelectRestaurant={(id) => setHighlightedId(id)}
            onDetectLocation={detectLocation}
          />
        </div>
      </section>

      {/* RESTAURANTS GRID */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink-900">
              {selectedCategory === 'all'
                ? location.city
                  ? `Nearby in ${location.city}`
                  : 'All Partner Kitchens'
                : `${categories.find((c) => c.slug === selectedCategory)?.name || ''} Spots`}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              {filteredRestaurants.length} restaurants matched
            </p>
          </div>
          {selectedCategory !== 'all' && (
            <button onClick={() => setSelectedCategory('all')} className="text-sm font-bold text-brand-500 hover:underline">
              Clear filter
            </button>
          )}
        </div>

        {osmCount > 0 && (
          <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900">
            <strong>Pakistan-wide live discovery active:</strong> Showing real nearby restaurants from OpenStreetMap for{' '}
            <strong>{location.displayLabel}</strong>. Partner kitchens include full menus &amp; online ordering;{' '}
            <span className="font-bold text-sky-700">Live Map · OSM</span> places link to real map coordinates &amp; directions while their menu awaits owner onboarding.
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
                <div className="h-44 animate-pulse bg-gray-200" />
                <div className="space-y-2.5 p-4">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
                  <div className="h-3.5 w-1/2 animate-pulse rounded bg-gray-100" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <p className="text-base font-bold text-ink-900">
              No restaurants found within {radiusKm || 'selected'} km of {location.displayLabel}.
            </p>
            {closestDistanceKm != null && (
              <p className="mt-1.5 text-sm text-ink-500">
                The nearest branch to your GPS location is <strong>{closestDistanceKm.toFixed(1)} km</strong> away.
              </p>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button onClick={() => setRadiusKm(10)} className="btn-secondary">
                Show Within 10 km
              </button>
              <button onClick={() => setRadiusKm(null)} className="btn-primary">
                Show All Nearest
              </button>
              <button onClick={() => setPickerOpen(true)} className="btn-secondary">
                Change Location
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRestaurants.map((rest) => (
              <RestaurantCard
                key={rest.id}
                restaurant={rest}
                highlighted={highlightedId === rest.id}
                onSelect={() => setHighlightedId(rest.id)}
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
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-ink-900">
            <Flame className="h-6 w-6 text-brand-500" /> Popular Dishes
          </h2>
          <p className="mt-1 text-sm text-ink-500">Tap any dish to customize options &amp; add to basket</p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popularItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-card"
              >
                <div className="relative h-40 w-full overflow-hidden bg-gray-100">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  {item.is_verified && (
                    <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      Verified PKR
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <p className="truncate text-[11px] font-bold uppercase tracking-wider text-brand-500">
                    {item.restaurant_name}
                  </p>
                  <h3 className="mt-0.5 truncate text-sm font-extrabold text-ink-900">{item.name}</h3>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-sm font-extrabold text-ink-900">{formatCurrency(item.price)}</span>
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white"
                      aria-label={`Quick add ${item.name}`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PROMO BANNER */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-600 to-ink-900 p-8 text-white shadow-card sm:p-12">
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
                <Tag className="h-3.5 w-3.5" /> Exclusive Offers
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Free delivery on orders Rs. 3,500+
              </h2>
              <p className="mt-2 text-sm text-brand-100 sm:text-base">
                Save more at checkout with promo codes <strong className="text-white">FOODIE10</strong> (10% off),{' '}
                <strong className="text-white">WELCOME200</strong>, or <strong className="text-white">EXPRESS50</strong>.
              </p>
            </div>
            <Link
              href="/restaurants"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-brand-600 shadow-lg transition hover:bg-brand-50"
            >
              Explore Map <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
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
