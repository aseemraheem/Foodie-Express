import Link from 'next/link';
import { Star, Clock, Bike, MapPin, ShieldCheck, AlertCircle } from 'lucide-react';
import type { Restaurant } from '@/lib/types';
import { formatCurrency, formatDistance, VERIFICATION_BADGE } from '@/lib/format';

interface Props {
  restaurant: Restaurant;
  highlighted?: boolean;
  onSelect?: () => void;
}

export function RestaurantCard({ restaurant, highlighted = false, onSelect }: Props) {
  const outside = restaurant.is_deliverable_here === false;
  const verBadge = restaurant.verification_status
    ? VERIFICATION_BADGE[restaurant.verification_status]
    : null;
  const fee = restaurant.dynamic_delivery_fee ?? restaurant.delivery_fee;
  const etaMin = restaurant.eta_min ?? restaurant.delivery_time_min;
  const etaMax = restaurant.eta_max ?? restaurant.delivery_time_max;
  const hasReviews = Number(restaurant.review_count) > 0 && Number(restaurant.rating) > 0;

  return (
    <div
      onMouseEnter={onSelect}
      className={`group overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
        highlighted
          ? 'border-brand-500 shadow-pink ring-2 ring-brand-500/20 -translate-y-0.5'
          : 'border-gray-100 shadow-soft hover:-translate-y-1 hover:shadow-card'
      }`}
    >
      <Link href={`/restaurants/${restaurant.slug || restaurant.id}${restaurant.branch?.id ? `?branch=${restaurant.branch.id}` : ''}`} className="block">
        <div className="relative h-44 w-full overflow-hidden bg-gray-100">
          <img
            src={restaurant.image_url}
            alt={restaurant.name}
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              outside ? 'opacity-70 grayscale-[30%]' : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {verBadge && (
              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold backdrop-blur-sm ${verBadge.className}`}>
                <ShieldCheck className="h-3 w-3" /> {verBadge.label}
              </span>
            )}
            {outside && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                <AlertCircle className="h-3 w-3" /> Outside zone
              </span>
            )}
          </div>

          <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
            {restaurant.distance_km != null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/85 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                <MapPin className="h-3 w-3 text-brand-400" />
                {formatDistance(restaurant.distance_km)}
              </span>
            )}
            {(restaurant.branches_count || 0) > 1 && (
              <span className="rounded-full bg-white/90 px-2 py-1 text-[10px] font-extrabold text-ink-900">
                {restaurant.branches_count} branches
              </span>
            )}
          </div>

          <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-ink-900 shadow backdrop-blur-sm">
            <Clock className="h-3 w-3 text-brand-500" />
            {etaMin}–{etaMax} min
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-base font-extrabold text-ink-900 group-hover:text-brand-600 transition">
              {restaurant.name}
            </h3>
            {hasReviews ? (
              <div className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(restaurant.rating).toFixed(1)}
              </div>
            ) : (
              <span className="shrink-0 rounded-lg bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500">
                Unrated
              </span>
            )}
          </div>

          <p className="mt-0.5 truncate text-xs font-medium text-ink-500">{restaurant.cuisine_type}</p>
          {restaurant.branch && (
            <p className="mt-1 truncate text-[11px] font-semibold text-ink-400">
              {restaurant.branch.branch_name} · {restaurant.branch.city}
            </p>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-xs text-ink-600">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Bike className="h-3.5 w-3.5 text-brand-500" />
              {outside ? (
                <span className="text-rose-600">Max {restaurant.delivery_radius_km} km</span>
              ) : Number(fee) === 0 ? (
                <span className="text-emerald-600">Free delivery</span>
              ) : (
                `${formatCurrency(fee)}`
              )}
            </span>
            <span className="text-[11px] text-ink-400">Min {formatCurrency(restaurant.branch?.min_order_amount ?? restaurant.min_order_amount)}</span>
          </div>
        </div>
      </Link>
    </div>
  );
}
