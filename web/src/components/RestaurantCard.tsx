'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Star,
  Clock,
  Bike,
  MapPin,
  ShieldCheck,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Plus,
  ExternalLink,
  Navigation,
  Phone,
  Globe2,
} from 'lucide-react';
import type { FoodItem, Restaurant } from '@/lib/types';
import { formatCurrency, formatDistance, VERIFICATION_BADGE } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

interface Props {
  restaurant: Restaurant;
  highlighted?: boolean;
  onSelect?: () => void;
  onOpenItem?: (item: FoodItem, branchId: string | null) => void;
}

export function RestaurantCard({ restaurant, highlighted = false, onSelect, onOpenItem }: Props) {
  const [showMenu, setShowMenu] = useState(false);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();

  const isOsm = restaurant.source === 'osm_live';
  const outside = !isOsm && restaurant.is_deliverable_here === false;
  const verBadge = !isOsm && restaurant.verification_status
    ? VERIFICATION_BADGE[restaurant.verification_status]
    : null;
  const fee = restaurant.dynamic_delivery_fee ?? restaurant.delivery_fee;
  const etaMin = restaurant.eta_min ?? restaurant.delivery_time_min;
  const etaMax = restaurant.eta_max ?? restaurant.delivery_time_max;
  const hasReviews = !isOsm && Number(restaurant.review_count) > 0 && Number(restaurant.rating) > 0;
  const inlineMenu = restaurant.menu || [];
  const osmLat = restaurant.branch?.latitude;
  const osmLng = restaurant.branch?.longitude;
  const osmUrl =
    restaurant.source_url ||
    (osmLat != null && osmLng != null
      ? `https://www.openstreetmap.org/?mlat=${osmLat}&mlon=${osmLng}#map=17/${osmLat}/${osmLng}`
      : 'https://www.openstreetmap.org');
  const gmapsDirectionsUrl =
    osmLat != null && osmLng != null
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${osmLat},${osmLng}`)}`
      : null;

  const handleQuickAdd = async (e: React.MouseEvent, item: FoodItem) => {
    e.stopPropagation();
    if (!user) {
      router.push('/login');
      return;
    }
    if ((item.customizations || []).length > 0 && onOpenItem) {
      onOpenItem(item, restaurant.branch?.id || null);
      return;
    }
    await addToCart(item.id, 1, '', { branch_id: restaurant.branch?.id || null });
  };

  if (isOsm) {
    return (
      <div
        onMouseEnter={onSelect}
        className={`group overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
          highlighted
            ? 'border-sky-500 shadow-lg ring-2 ring-sky-500/20 -translate-y-0.5'
            : 'border-gray-100 shadow-soft hover:-translate-y-1 hover:shadow-card'
        }`}
      >
        <a href={osmUrl} target="_blank" rel="noreferrer" className="block">
          <div className="relative h-44 w-full overflow-hidden bg-gray-100">
            <img
              src={restaurant.image_url}
              alt={restaurant.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                <Globe2 className="h-3 w-3" /> Live Map · OSM
              </span>
            </div>

            <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
              {restaurant.distance_km != null && (
                <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/90 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                  <MapPin className="h-3 w-3 text-sky-400" />
                  {formatDistance(restaurant.distance_km)}
                </span>
              )}
            </div>

            <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-sky-700 shadow backdrop-blur-sm">
              <ExternalLink className="h-3 w-3" /> View Map
            </div>
          </div>

          <div className="p-4 pb-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="truncate text-base font-extrabold text-ink-900 group-hover:text-sky-600 transition">
                {restaurant.name}
              </h3>
              <span className="shrink-0 rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                OSM Live
              </span>
            </div>

            <p className="mt-0.5 truncate text-xs font-medium text-ink-500">{restaurant.cuisine_type}</p>
            <p className="mt-1 truncate text-[11px] font-semibold text-ink-400">
              {restaurant.address || `${restaurant.branch?.city || 'Pakistan'}`}
            </p>
            {restaurant.phone && (
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-ink-600">
                <Phone className="h-3 w-3 text-sky-600" /> {restaurant.phone}
              </p>
            )}
            {restaurant.branch?.opening_hours && (
              <p className="mt-0.5 truncate text-[10px] text-ink-400">
                {restaurant.branch.opening_hours}
              </p>
            )}
          </div>
        </a>

        <div className="flex items-center justify-between gap-2 border-t border-gray-100 bg-sky-50/50 px-4 py-2.5">
          <span className="truncate text-[10px] font-semibold text-sky-800">
            Menu pending owner onboarding
          </span>
          {gmapsDirectionsUrl && (
            <a
              href={gmapsDirectionsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-ink-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-ink-800"
            >
              <Navigation className="h-3 w-3" /> Directions
            </a>
          )}
        </div>
      </div>
    );
  }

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
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/90 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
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

        <div className="p-4 pb-3">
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
            <span className="text-[11px] text-ink-400">
              Min {formatCurrency(restaurant.branch?.min_order_amount ?? restaurant.min_order_amount)}
            </span>
          </div>
        </div>
      </Link>

      {/* Inline Complete Menu Toggle */}
      {inlineMenu.length > 0 && (
        <div className="border-t border-gray-100 bg-gray-50/70 px-4 py-2.5">
          <button
            type="button"
            onClick={() => setShowMenu((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-extrabold text-brand-600 hover:text-brand-700"
          >
            <span>{showMenu ? 'Hide Complete Menu' : `Show Complete Menu (${inlineMenu.length} dishes)`}</span>
            {showMenu ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showMenu && (
            <div className="mt-2.5 max-h-64 divide-y divide-gray-200 overflow-y-auto rounded-xl border border-gray-200 bg-white">
              {inlineMenu.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onOpenItem?.(item, restaurant.branch?.id || null)}
                  className="flex cursor-pointer items-center justify-between gap-2 p-2.5 hover:bg-brand-50/40"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-ink-900">{item.name}</p>
                    <p className="truncate text-[10px] text-ink-500">{item.menu_section || 'Menu'} · {formatCurrency(item.price)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleQuickAdd(e, item)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white hover:bg-brand-600"
                    aria-label={`Add ${item.name}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
