'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  Search,
  SlidersHorizontal,
  X,
  MapPin,
  Map as MapIcon,
  List,
  Columns2,
  Crosshair,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { Category, Restaurant } from '@/lib/types';
import { RestaurantCard } from '@/components/RestaurantCard';
import { FoodItemModal } from '@/components/FoodItemModal';
import { useLocation } from '@/context/LocationContext';
import type { FoodItem } from '@/lib/types';

const RestaurantMap = dynamic(() => import('@/components/RestaurantMap'), { ssr: false });

function RestaurantsContent() {
  const params = useSearchParams();
  const { location, radiusKm, setRadiusKm, setPickerOpen, detectLocation, setManualLocation } = useLocation();

  const [search, setSearch] = useState(params.get('search') || '');
  const [category, setCategory] = useState(params.get('category') || 'all');
  const [sort, setSort] = useState('nearest');
  const [openOnly, setOpenOnly] = useState(false);
  const [deliverableOnly, setDeliverableOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>(
    params.get('view') === 'map' ? 'map' : 'list'
  );
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [closestDistanceKm, setClosestDistanceKm] = useState<number | null>(null);
  const [osmCount, setOsmCount] = useState(0);
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories', { auth: false })
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({ include_menu: 'true' });
        if (search.trim()) qs.set('search', search.trim());
        if (category !== 'all') qs.set('category', category);
        if (location.lat != null && location.lng != null) {
          qs.set('lat', String(location.lat));
          qs.set('lng', String(location.lng));
          if (radiusKm) qs.set('radius_km', String(radiusKm));
        } else if (location.city) {
          qs.set('city', location.city);
        }
        if (sort) qs.set('sort', sort);
        if (openOnly) qs.set('open', 'true');
        if (deliverableOnly) qs.set('deliverable_only', 'true');

        const data = await apiRequest<{ restaurants: Restaurant[]; closest_distance_km?: number | null; osm_count?: number }>(
          `/restaurants?${qs.toString()}`,
          { auth: false, signal: controller.signal }
        );
        setRestaurants(data.restaurants || []);
        setOsmCount(data.osm_count || 0);
        setClosestDistanceKm(data.closest_distance_km ?? null);
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, sort, openOnly, deliverableOnly, location.city, location.lat, location.lng, radiusKm]);

  const handleMapCenterChange = async (lat: number, lng: number) => {
    try {
      const rev = await apiRequest<{ city: string; neighborhood: string; supported_city_match: string | null }>(
        `/locations/reverse?lat=${lat}&lng=${lng}`,
        { auth: false }
      );
      const c = rev.supported_city_match || rev.city || 'Detected Location';
      setManualLocation({
        city: c,
        neighborhood: rev.neighborhood || '',
        lat,
        lng,
        label: rev.neighborhood ? `${rev.neighborhood}, ${c}` : c,
      });
    } catch {
      setManualLocation({ city: 'GPS Location', neighborhood: 'Map Area', lat, lng, label: `${lat.toFixed(3)}, ${lng.toFixed(3)}` });
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">
              {location.city ? `Restaurants in ${location.city}` : 'Explore All Restaurants'}
            </h1>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 hover:bg-brand-100"
            >
              <MapPin className="h-3.5 w-3.5 text-brand-500" />
              {location.source === 'none' ? 'Select Area' : location.displayLabel}
            </button>
          </div>
          <p className="mt-1 text-sm text-ink-500">
            {restaurants.length} restaurants found{osmCount > 0 ? ` (${osmCount} live via OpenStreetMap)` : ''} · Drag the map anywhere in Pakistan &amp; tap &quot;Search This Area&quot;.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurant, dish, or area..."
              className="input-field !pl-10 !pr-9"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-ink-900">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={detectLocation}
            className="btn-secondary !px-3.5 !py-2.5 text-xs"
            title="Use current GPS location"
          >
            <Crosshair className="h-4 w-4 text-brand-500" /> GPS
          </button>

          {/* View Mode Toggle */}
          <div className="flex rounded-xl border border-gray-200 bg-white p-1">
            {([
              ['split', 'Split', Columns2],
              ['list', 'List', List],
              ['map', 'Map', MapIcon],
            ] as const).map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  viewMode === mode ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-gray-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-soft">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <button
            onClick={() => setCategory('all')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              category === 'all' ? 'bg-brand-500 text-white shadow-pink' : 'bg-gray-100 text-ink-700 hover:bg-gray-200'
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.slug)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                category === c.slug ? 'bg-brand-500 text-white shadow-pink' : 'bg-gray-100 text-ink-700 hover:bg-gray-200'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
          {/* Distance Radius Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-bold text-ink-500">Radius:</span>
            {[3, 5, 10, 20, null].map((r) => (
              <button
                key={String(r)}
                onClick={() => setRadiusKm(r)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  radiusKm === r
                    ? 'bg-ink-900 text-white'
                    : 'border border-gray-200 bg-gray-50 text-ink-700 hover:border-brand-300'
                }`}
              >
                {r ? `≤ ${r} km` : 'Any'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink-700">
              <input
                type="checkbox"
                checked={deliverableOnly}
                onChange={(e) => setDeliverableOnly(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
              />
              Delivers to me
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink-700">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
              />
              Open Now
            </label>
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-4 w-4 text-gray-400" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-bold text-ink-800 outline-none focus:border-brand-500"
              >
                <option value="nearest">Nearest</option>
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
                <option value="fastest">Fastest Delivery</option>
                <option value="delivery_fee">Lowest Delivery Fee</option>
                <option value="name">A – Z</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {osmCount > 0 && (
        <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900">
          Showing <strong>{osmCount} live OpenStreetMap locations</strong> near <strong>{location.displayLabel}</strong> alongside onboarded partner kitchens. Live OSM places show real coordinates, hours &amp; directions — online ordering &amp; menus become active once the owner is onboarded in Admin.
        </div>
      )}

      {/* Main Layout */}
      <div className={`mt-5 grid gap-5 ${viewMode === 'split' ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        {viewMode !== 'map' && (
          <div className={viewMode === 'split' ? 'lg:col-span-7' : ''}>
            {loading ? (
              <div className={`grid gap-5 ${viewMode === 'split' ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-72 animate-pulse rounded-2xl bg-gray-200" />
                ))}
              </div>
            ) : restaurants.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-14 text-center">
                <h3 className="text-lg font-extrabold text-ink-900">No restaurants match your location filters</h3>
                <p className="mt-1.5 text-sm text-ink-500">
                  {closestDistanceKm != null
                    ? `Closest branch to your GPS location is ${closestDistanceKm.toFixed(1)} km away.`
                    : 'Try widening your distance radius, unchecking "Delivers to me", or changing cities.'}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    onClick={() => {
                      setSearch('');
                      setCategory('all');
                      setRadiusKm(null);
                      setDeliverableOnly(false);
                      setOpenOnly(false);
                    }}
                    className="btn-primary"
                  >
                    Reset Filters
                  </button>
                  <button onClick={() => setPickerOpen(true)} className="btn-secondary">
                    Change City
                  </button>
                </div>
              </div>
            ) : (
              <div className={`grid gap-5 ${viewMode === 'split' ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {restaurants.map((rest) => (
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
          </div>
        )}

        {viewMode !== 'list' && (
          <div className={viewMode === 'split' ? 'lg:col-span-5' : ''}>
            <div className={`sticky top-20 ${viewMode === 'map' ? 'h-[620px]' : 'h-[480px] lg:h-[calc(100vh-110px)]'}`}>
              <RestaurantMap
                restaurants={restaurants}
                userLat={location.lat}
                userLng={location.lng}
                radiusKm={radiusKm}
                selectedRestaurantId={highlightedId}
                onSelectRestaurant={(id) => setHighlightedId(id)}
                onDetectLocation={detectLocation}
                onMapCenterChange={handleMapCenterChange}
              />
            </div>
          </div>
        )}
      </div>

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

export default function RestaurantsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-ink-500">Loading map &amp; restaurants...</div>}>
      <RestaurantsContent />
    </Suspense>
  );
}
