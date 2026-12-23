'use client';

import React from 'react';
import Link from 'next/link';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/format';

export function CartDrawer() {
  const { user } = useAuth();
  const { cart, drawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();

  if (!drawerOpen) return null;

  const remainingForFree = Math.max(0, cart.summary.free_delivery_threshold - cart.summary.subtotal);
  const freeProgress = Math.min(100, (cart.summary.subtotal / cart.summary.free_delivery_threshold) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-slide-in">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-ink-900">Your Basket</h2>
            {cart.restaurant && (
              <p className="text-xs font-medium text-ink-500">From {cart.restaurant.name}</p>
            )}
          </div>
          <button
            onClick={() => setDrawerOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-ink-600 transition hover:bg-gray-200"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!user ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-ink-900">Sign in to start ordering</h3>
            <p className="mt-2 text-sm text-ink-500">
              Your cart is synced across web and mobile so you never lose your cravings.
            </p>
            <Link href="/login" onClick={() => setDrawerOpen(false)} className="btn-primary mt-6 w-full">
              Log in or Register
            </Link>
          </div>
        ) : cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-ink-900">Your basket is empty</h3>
            <p className="mt-2 text-sm text-ink-500">
              Explore restaurants and add delicious dishes to get started.
            </p>
            <Link href="/restaurants" onClick={() => setDrawerOpen(false)} className="btn-primary mt-6">
              Browse Restaurants
            </Link>
          </div>
        ) : (
          <>
            {/* Free delivery progress */}
            <div className="border-b border-gray-100 bg-brand-50/70 px-5 py-3">
              <div className="flex items-center justify-between text-xs font-semibold text-brand-700">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5" />
                  {remainingForFree === 0
                    ? 'Free delivery unlocked!'
                    : `Add ${formatCurrency(remainingForFree)} for free delivery`}
                </span>
                <span>{Math.round(freeProgress)}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-100">
                <div
                  className="h-full rounded-full bg-brand-500 transition-all duration-300"
                  style={{ width: `${freeProgress}%` }}
                />
              </div>
            </div>

            <div className="flex-1 divide-y divide-gray-100 overflow-y-auto px-5">
              {cart.items.map((item) => (
                <div key={item.id} className="flex gap-3 py-4">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="truncate text-sm font-bold text-ink-900">{item.name}</h4>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-gray-400 transition hover:text-rose-500"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {item.special_instructions && (
                      <p className="mt-0.5 truncate text-xs text-ink-500">Note: {item.special_instructions}</p>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-extrabold text-ink-900">
                        {formatCurrency(item.line_total)}
                      </span>
                      <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-0.5">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-ink-700 shadow-sm hover:bg-brand-50 hover:text-brand-600"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-ink-700 shadow-sm hover:bg-brand-50 hover:text-brand-600"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-100 bg-gray-50 p-5">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-ink-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-ink-900">{formatCurrency(cart.summary.subtotal)}</span>
                </div>
                <div className="flex justify-between text-ink-600">
                  <span>Delivery fee</span>
                  <span className="font-semibold text-ink-900">
                    {cart.summary.delivery_fee === 0 ? (
                      <span className="text-emerald-600">Free</span>
                    ) : (
                      formatCurrency(cart.summary.delivery_fee)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-ink-600">
                  <span>Service fee (5%)</span>
                  <span className="font-semibold text-ink-900">{formatCurrency(cart.summary.service_fee)}</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-extrabold text-ink-900">
                  <span>Total</span>
                  <span>{formatCurrency(cart.summary.total_amount)}</span>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <Link
                  href="/cart"
                  onClick={() => setDrawerOpen(false)}
                  className="btn-secondary !px-3"
                >
                  View Cart
                </Link>
                <Link
                  href="/checkout"
                  onClick={() => setDrawerOpen(false)}
                  className="btn-primary !px-3"
                >
                  Checkout <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
