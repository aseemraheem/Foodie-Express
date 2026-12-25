'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus, Minus, Trash2, ShoppingBag, ArrowRight, Tag, Truck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/format';

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { cart, updateQuantity, removeItem, clearCart, applyPromo, promoCode } = useCart();
  const [promoInput, setPromoInput] = useState(promoCode);

  if (authLoading) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-ink-500">Loading your basket...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-ink-900">Sign in to view your cart</h1>
        <p className="mt-2 text-sm text-ink-500">Log in or create a free account to add dishes and place orders.</p>
        <Link href="/login" className="btn-primary mt-6">
          Log in / Register
        </Link>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gray-100 text-gray-400">
          <ShoppingBag className="h-10 w-10" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-ink-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-ink-500">Discover delicious restaurants near you and build your next meal.</p>
        <Link href="/restaurants" className="btn-primary mt-6">
          Browse Restaurants <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const remainingForFree = Math.max(0, cart.summary.free_delivery_threshold - cart.summary.subtotal);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">Your Basket</h1>
          <p className="mt-1 text-sm text-ink-500">
            Ordering from{' '}
            <Link href={`/restaurants/${cart.restaurant?.slug}`} className="font-bold text-brand-500 hover:underline">
              {cart.restaurant?.name}
            </Link>
          </p>
        </div>
        <button onClick={clearCart} className="text-sm font-bold text-rose-600 hover:underline">
          Clear Cart
        </button>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">
            <Truck className="h-4 w-4 shrink-0" />
            {remainingForFree === 0
              ? 'Awesome! You unlocked free delivery on this order.'
              : `Add ${formatCurrency(remainingForFree)} more to unlock free delivery!`}
          </div>

          <div className="card divide-y divide-gray-100">
            {cart.items.map((item) => (
              <div key={item.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <img src={item.image_url} alt={item.name} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-extrabold text-ink-900">{item.name}</h3>
                  <p className="line-clamp-1 text-xs text-ink-500">{item.description}</p>
                  {(item.selected_customizations || []).length > 0 && (
                    <p className="mt-1 text-xs font-semibold text-ink-600">
                      Options: {item.selected_customizations!.map((c) => c.option_name).join(', ')}
                    </p>
                  )}
                  {item.special_instructions && (
                    <p className="mt-1 text-xs font-medium text-brand-600">Note: {item.special_instructions}</p>
                  )}
                  <p className="mt-1 text-xs font-semibold text-ink-400">
                    {formatCurrency(item.effective_unit_price ?? item.unit_price)} each
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <span className="text-base font-extrabold text-ink-900">{formatCurrency(item.line_total)}</span>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-ink-700 shadow-sm hover:text-brand-600"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-ink-700 shadow-sm hover:text-brand-600"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 text-gray-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary */}
        <aside>
          <div className="card sticky top-24 p-6">
            <h2 className="text-lg font-extrabold text-ink-900">Order Summary</h2>

            <div className="mt-4">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-500">
                <Tag className="h-3.5 w-3.5 text-brand-500" /> Promo Code
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="FOODIE10"
                  className="input-field !py-2 text-xs font-bold uppercase"
                />
                <button
                  type="button"
                  onClick={() => applyPromo(promoInput)}
                  className="btn-dark !px-4 !py-2 text-xs"
                >
                  Apply
                </button>
              </div>
              {cart.summary.promo_applied && (
                <p className="mt-1.5 text-xs font-semibold text-emerald-600">
                  ✓ {cart.summary.promo_applied.code} applied ({cart.summary.promo_applied.label})
                </p>
              )}
              {cart.summary.promo_error && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">{cart.summary.promo_error}</p>
              )}
              <p className="mt-1.5 text-[11px] text-ink-400">Try: FOODIE10, WELCOME200, EXPRESS50</p>
            </div>

            <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-sm">
              <div className="flex justify-between text-ink-600">
                <span>Subtotal ({cart.item_count} {cart.item_count === 1 ? 'item' : 'items'})</span>
                <span className="font-semibold text-ink-900">{formatCurrency(cart.summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Delivery fee</span>
                <span className="font-semibold text-ink-900">
                  {cart.summary.delivery_fee === 0 ? <span className="text-emerald-600">Free</span> : formatCurrency(cart.summary.delivery_fee)}
                </span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Service fee</span>
                <span className="font-semibold text-ink-900">{formatCurrency(cart.summary.service_fee)}</span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Est. Tax (5%)</span>
                <span className="font-semibold text-ink-900">{formatCurrency(cart.summary.tax_amount)}</span>
              </div>
              {cart.summary.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span className="font-bold">− {formatCurrency(cart.summary.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-extrabold text-ink-900">
                <span>Total</span>
                <span>{formatCurrency(cart.summary.total_amount)}</span>
              </div>
            </div>

            <Link href="/checkout" className="btn-primary mt-5 w-full !py-3">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
