'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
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
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { FoodItem, Restaurant } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { FoodItemModal } from '@/components/FoodItemModal';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

export default function RestaurantDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { cart, addToCart, setDrawerOpen } = useCart();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menu, setMenu] = useState<FoodItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'popular' | 'veg' | 'spicy'>('all');
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const data = await apiRequest<{ restaurant: Restaurant; menu: FoodItem[] }>(
          `/restaurants/${params.id}`,
          { auth: false }
        );
        if (!active) return;
        setRestaurant(data.restaurant);
        setMenu(data.menu);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Restaurant not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [params.id]);

  const filteredMenu = menu.filter((item) => {
    if (filter === 'popular') return item.is_popular;
    if (filter === 'veg') return item.is_vegetarian;
    if (filter === 'spicy') return item.is_spicy;
    return true;
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-3xl bg-gray-200" />
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-gray-200" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-ink-900">Restaurant not found</h1>
        <p className="mt-2 text-sm text-ink-500">{error || 'This kitchen may have been removed.'}</p>
        <Link href="/restaurants" className="btn-primary mt-6">
          <ArrowLeft className="h-4 w-4" /> Back to Restaurants
        </Link>
      </div>
    );
  }

  const handleQuickAdd = async (e: React.MouseEvent, item: FoodItem) => {
    e.stopPropagation();
    if (!user) {
      router.push('/login');
      return;
    }
    await addToCart(item.id, 1);
  };

  return (
    <div className="pb-12">
      {/* Restaurant Banner */}
      <div className="relative h-64 w-full bg-ink-950 sm:h-80">
        <img
          src={restaurant.cover_image_url || restaurant.image_url}
          alt={restaurant.name}
          className="h-full w-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/50 to-transparent" />

        <div className="absolute inset-x-0 top-4 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/restaurants"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-ink-900 shadow backdrop-blur hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Restaurants
          </Link>
        </div>

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-4 pb-6 text-white sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {restaurant.category_name && (
              <span className="rounded-full bg-brand-500 px-3 py-0.5 text-xs font-bold">
                {restaurant.category_name}
              </span>
            )}
            <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${restaurant.is_open ? 'bg-emerald-500' : 'bg-rose-500'}`}>
              {restaurant.is_open ? 'Open Now' : 'Closed'}
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{restaurant.name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-200">{restaurant.description}</p>

          <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-gray-100">
            <span className="inline-flex items-center gap-1">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {Number(restaurant.rating).toFixed(1)} ({restaurant.review_count} reviews)
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4 text-brand-400" />
              {restaurant.delivery_time_min}–{restaurant.delivery_time_max} min
            </span>
            <span className="inline-flex items-center gap-1">
              <Bike className="h-4 w-4 text-brand-400" />
              {formatCurrency(restaurant.delivery_fee)} delivery · Min {formatCurrency(restaurant.min_order_amount)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4 text-brand-400" />
              {restaurant.address}
            </span>
          </div>
        </div>
      </div>

      {/* Menu Section + Sticky Mini Cart */}
      <div className="mx-auto mt-8 grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-ink-900">Menu ({filteredMenu.length})</h2>
            <div className="flex flex-wrap gap-2">
              {([
                ['all', 'All Items'],
                ['popular', 'Popular'],
                ['veg', 'Vegetarian'],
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

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="group flex cursor-pointer gap-3.5 rounded-2xl border border-gray-100 bg-white p-3.5 shadow-soft transition hover:border-brand-200 hover:shadow-card"
              >
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.is_popular && (
                        <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-600">
                          Popular
                        </span>
                      )}
                      {item.is_spicy && <Flame className="h-3.5 w-3.5 text-rose-500" />}
                      {item.is_vegetarian && <Leaf className="h-3.5 w-3.5 text-emerald-600" />}
                    </div>
                    <h3 className="mt-1 text-sm font-extrabold text-ink-900 group-hover:text-brand-600">
                      {item.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-500">{item.description}</p>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-sm font-extrabold text-ink-900">{formatCurrency(item.price)}</span>
                    {item.original_price && item.original_price > item.price && (
                      <span className="text-xs text-gray-400 line-through">
                        {formatCurrency(item.original_price)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  {item.is_available && restaurant.is_open ? (
                    <button
                      onClick={(e) => handleQuickAdd(e, item)}
                      className="absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-md transition hover:bg-brand-500 hover:text-white"
                      aria-label={`Add ${item.name}`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-[10px] font-bold text-white">
                      Sold Out
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky Sidebar Basket */}
        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-ink-900">
                <ShoppingBag className="h-5 w-5 text-brand-500" /> Your Order
              </h3>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-600">
                {cart.item_count} items
              </span>
            </div>

            {cart.items.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-ink-500">Hungry? Tap any dish to add it to your basket.</p>
              </div>
            ) : (
              <>
                <p className="mt-2 text-xs font-medium text-ink-500">From {cart.restaurant?.name}</p>
                <div className="mt-3 max-h-60 space-y-2.5 overflow-y-auto border-y border-gray-100 py-3">
                  {cart.items.map((ci) => (
                    <div key={ci.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-ink-800">
                        {ci.quantity}× {ci.name}
                      </span>
                      <span className="shrink-0 font-bold text-ink-900">{formatCurrency(ci.line_total)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-ink-600">
                    <span>Subtotal</span>
                    <span className="font-semibold">{formatCurrency(cart.summary.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-ink-600">
                    <span>Delivery fee</span>
                    <span className="font-semibold">
                      {cart.summary.delivery_fee === 0 ? 'Free' : formatCurrency(cart.summary.delivery_fee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-ink-600">
                    <span>Service fee (5%)</span>
                    <span className="font-semibold">{formatCurrency(cart.summary.service_fee)}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 text-sm font-extrabold text-ink-900">
                    <span>Total</span>
                    <span>{formatCurrency(cart.summary.total_amount)}</span>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <Link href="/checkout" className="btn-primary w-full">
                    Proceed to Checkout <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button onClick={() => setDrawerOpen(true)} className="btn-secondary w-full !py-2">
                    Edit Basket
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {selectedItem && (
        <FoodItemModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      )}
    </div>
  );
}
