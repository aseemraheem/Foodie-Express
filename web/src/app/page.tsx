'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
  Flame,
  Tag,
  Plus,
  Zap,
  Star,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { Category, FoodItem, Restaurant } from '@/lib/types';
import { RestaurantCard } from '@/components/RestaurantCard';
import { FoodItemModal } from '@/components/FoodItemModal';
import { formatCurrency } from '@/lib/format';

export default function HomePage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [popularItems, setPopularItems] = useState<FoodItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [catRes, restRes, itemRes] = await Promise.all([
          apiRequest<{ categories: Category[] }>('/categories', { auth: false }),
          apiRequest<{ restaurants: Restaurant[] }>('/restaurants', { auth: false }),
          apiRequest<{ items: FoodItem[] }>('/food-items?popular=true', { auth: false }),
        ]);
        if (!active) return;
        setCategories(catRes.categories);
        setRestaurants(restRes.restaurants);
        setPopularItems(itemRes.items.slice(0, 8));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load restaurants.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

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
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-brand-900/35" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/40 bg-brand-500/20 px-3.5 py-1 text-xs font-bold text-brand-200 backdrop-blur">
              <Zap className="h-3.5 w-3.5 text-brand-400" />
              Use code <span className="text-white">WELCOME200</span> for Rs. 200 off!
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Cravings delivered <span className="text-brand-400">lightning fast</span> to your door.
            </h1>

            <p className="mt-4 text-base leading-relaxed text-gray-300 sm:text-lg">
              Order from top-rated local kitchens — smash burgers, wood-fired pizza, dum biryani, sushi &amp; artisan desserts. Live tracking from kitchen to doorstep.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="h-5 w-5 shrink-0 text-brand-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search burgers, pizza, biryani, sushi, or restaurants..."
                  className="w-full py-2.5 text-sm font-medium text-ink-900 placeholder:text-gray-400 outline-none"
                />
              </div>
              <button type="submit" className="btn-primary !rounded-xl !px-6 !py-3 whitespace-nowrap">
                Find Food <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Trust Stats */}
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-gray-300">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-400" />
                <span><strong className="text-white">25 min</strong> avg delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span><strong className="text-white">4.8/5</strong> customer rating</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span><strong className="text-white">Live</strong> order tracking</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink-900">Explore Cuisines</h2>
            <p className="mt-1 text-sm text-ink-500">Tap a craving to filter nearby restaurants</p>
          </div>
          <Link href="/restaurants" className="inline-flex items-center gap-1 text-sm font-bold text-brand-500 hover:text-brand-600">
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="no-scrollbar mt-5 flex gap-3 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`group flex shrink-0 flex-col items-center gap-2 rounded-2xl border px-4 py-3 transition ${
              selectedCategory === 'all'
                ? 'border-brand-500 bg-brand-500 text-white shadow-pink'
                : 'border-gray-200 bg-white text-ink-800 hover:border-brand-300'
            }`}
          >
            <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${selectedCategory === 'all' ? 'bg-white/20' : 'bg-brand-50 text-brand-500'}`}>
              <Sparkles className="h-6 w-6" />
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
                <div className="h-14 w-14 overflow-hidden rounded-xl bg-gray-100">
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

      {/* RESTAURANTS GRID */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink-900">
              {selectedCategory === 'all'
                ? 'Top Rated Kitchens'
                : `${categories.find((c) => c.slug === selectedCategory)?.name || ''} Spots`}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              {filteredRestaurants.length} restaurants ready to cook fresh
            </p>
          </div>
          {selectedCategory !== 'all' && (
            <button onClick={() => setSelectedCategory('all')} className="text-sm font-bold text-brand-500 hover:underline">
              Clear filter
            </button>
          )}
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
                <div className="h-48 animate-pulse bg-gray-200" />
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
            <p className="text-base font-bold text-ink-900">No restaurants match this category yet.</p>
            <button onClick={() => setSelectedCategory('all')} className="btn-primary mt-4">
              Show All Restaurants
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRestaurants.map((rest) => (
              <RestaurantCard key={rest.id} restaurant={rest} />
            ))}
          </div>
        )}
      </section>

      {/* TRENDING DISHES */}
      {popularItems.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-ink-900">
                <Flame className="h-6 w-6 text-brand-500" /> Trending Dishes
              </h2>
              <p className="mt-1 text-sm text-ink-500">Customer favorites ordered again and again</p>
            </div>
          </div>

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
                  {item.original_price && item.original_price > item.price && (
                    <span className="absolute left-3 top-3 rounded-full bg-brand-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {Math.round(((item.original_price - item.price) / item.original_price) * 100)}% OFF
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <p className="truncate text-[11px] font-bold uppercase tracking-wider text-brand-500">
                    {item.restaurant_name}
                  </p>
                  <h3 className="mt-0.5 truncate text-sm font-extrabold text-ink-900">{item.name}</h3>
                  <div className="mt-3 flex items-center justify-between">
                    <div>
                      <span className="text-sm font-extrabold text-ink-900">{formatCurrency(item.price)}</span>
                      {item.original_price && item.original_price > item.price && (
                        <span className="ml-1.5 text-xs text-gray-400 line-through">
                          {formatCurrency(item.original_price)}
                        </span>
                      )}
                    </div>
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
                Free delivery on orders Rs. 2,500+
              </h2>
              <p className="mt-2 text-sm text-brand-100 sm:text-base">
                Plus save even more at checkout with promo codes <strong className="text-white">FOODIE10</strong> (10% off),{' '}
                <strong className="text-white">WELCOME200</strong>, or <strong className="text-white">EXPRESS50</strong>.
              </p>
            </div>
            <Link
              href="/restaurants"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-brand-600 shadow-lg transition hover:bg-brand-50"
            >
              Order Now <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {selectedItem && (
        <FoodItemModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      )}
    </div>
  );
}
