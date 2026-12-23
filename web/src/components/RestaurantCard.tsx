import Link from 'next/link';
import { Star, Clock, Bike, Sparkles } from 'lucide-react';
import type { Restaurant } from '@/lib/types';
import { formatCurrency } from '@/lib/format';

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  return (
    <Link
      href={`/restaurants/${restaurant.slug || restaurant.id}`}
      className="group block overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card"
    >
      <div className="relative h-48 w-full overflow-hidden bg-gray-100">
        <img
          src={restaurant.image_url}
          alt={restaurant.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {restaurant.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
              <Sparkles className="h-3 w-3" /> Popular
            </span>
          )}
          {!restaurant.is_open && (
            <span className="rounded-full bg-ink-900/90 px-2.5 py-1 text-[11px] font-bold text-white">
              Closed
            </span>
          )}
        </div>

        <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-ink-900 shadow backdrop-blur-sm">
          <Clock className="h-3.5 w-3.5 text-brand-500" />
          {restaurant.delivery_time_min}–{restaurant.delivery_time_max} min
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-base font-extrabold text-ink-900 group-hover:text-brand-600 transition">
            {restaurant.name}
          </h3>
          <div className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {Number(restaurant.rating).toFixed(1)}
          </div>
        </div>

        <p className="mt-1 truncate text-xs font-medium text-ink-500">{restaurant.cuisine_type}</p>

        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-ink-600">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Bike className="h-3.5 w-3.5 text-brand-500" />
            {Number(restaurant.delivery_fee) === 0 ? (
              <span className="text-emerald-600">Free delivery</span>
            ) : (
              `${formatCurrency(restaurant.delivery_fee)} delivery`
            )}
          </span>
          <span className="text-ink-400">Min {formatCurrency(restaurant.min_order_amount)}</span>
        </div>
      </div>
    </Link>
  );
}
