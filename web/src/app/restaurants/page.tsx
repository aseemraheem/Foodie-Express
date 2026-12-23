'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { Category, Restaurant } from '@/lib/types';
import { RestaurantCard } from '@/components/RestaurantCard';

function RestaurantsContent() {
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [category, setCategory] = useState(params.get('category') || 'all');
  const [sort, setSort] = useState('featured');
  const [openOnly, setOpenOnly] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories', { auth: false })
      .then((d) => setCategories(d.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (search.trim()) qs.set('search', search.trim());
        if (category !== 'all') qs.set('category', category);
        if (sort) qs.set('sort', sort);
        if (openOnly) qs.set('open', 'true');
        const data = await apiRequest<{ restaurants: Restaurant[] }>(`/restaurants?${qs.toString()}`, {
          auth: false,
          signal: controller.signal,
        });
        setRestaurants(data.restaurants);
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
  }, [search, category, sort, openOnly]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">All Restaurants</h1>
          <p className="mt-1 text-sm text-ink-500">
            Browse, filter by cuisine, or search any dish across all partner kitchens.
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search restaurants or food items..."
            className="input-field !pl-10 !pr-9"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-ink-900"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filters bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-soft lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:pb-0">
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
                category === c.slug
                  ? 'bg-brand-500 text-white shadow-pink'
                  : 'bg-gray-100 text-ink-700 hover:bg-gray-200'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-700">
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
              <option value="featured">Recommended</option>
              <option value="rating">Highest Rated</option>
              <option value="delivery_time">Fastest Delivery</option>
              <option value="delivery_fee">Lowest Delivery Fee</option>
              <option value="name">A – Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-gray-200" />
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-gray-300 bg-white p-14 text-center">
          <h3 className="text-lg font-extrabold text-ink-900">No restaurants found</h3>
          <p className="mt-1.5 text-sm text-ink-500">Try a different keyword or reset your cuisine filter.</p>
          <button
            onClick={() => {
              setSearch('');
              setCategory('all');
              setOpenOnly(false);
            }}
            className="btn-primary mt-5"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((rest) => (
            <RestaurantCard key={rest.id} restaurant={rest} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function RestaurantsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-ink-500">Loading restaurants...</div>}>
      <RestaurantsContent />
    </Suspense>
  );
}
