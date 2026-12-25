'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapPin, Banknote, CreditCard, Plus, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { Address, OrderDetail } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { formatCurrency } from '@/lib/format';

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { cart, promoCode, refreshCart } = useCart();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'ONLINE_SIMULATED'>('COD');
  const [notes, setNotes] = useState('');
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    street_address: '',
    apartment: '',
    city: 'Lahore',
    postal_code: '',
    delivery_instructions: '',
  });
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setCustomerPhone(user.phone || '');
    apiRequest<{ addresses: Address[] }>('/addresses')
      .then((d) => {
        setAddresses(d.addresses);
        const def = d.addresses.find((a) => a.is_default) || d.addresses[0];
        if (def) setSelectedAddressId(def.id);
        else setShowNewAddr(true);
      })
      .catch(() => {});
  }, [user]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await apiRequest<{ address: Address }>('/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...newAddr, is_default: true }),
      });
      setAddresses((prev) => [data.address, ...prev]);
      setSelectedAddressId(data.address.id);
      setShowNewAddr(false);
      setNewAddr({ label: 'Home', street_address: '', apartment: '', city: 'Lahore', postal_code: '', delivery_instructions: '' });
      showToast('Delivery address saved!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address.', 'error');
    }
  };

  const handlePlaceOrder = async () => {
    setError('');
    if (!selectedAddressId) {
      setError('Please select or add a delivery address.');
      return;
    }
    setPlacing(true);
    try {
      const res = await apiRequest<{ order: OrderDetail }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          address_id: selectedAddressId,
          customer_phone: customerPhone,
          payment_method: paymentMethod,
          promo_code: promoCode,
          customer_notes: notes,
        }),
      });
      await refreshCart('');
      showToast(`Order ${res.order.order_number} placed!`, 'success');
      router.push(`/orders/${res.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place order.');
    } finally {
      setPlacing(false);
    }
  };

  if (authLoading) return <div className="py-20 text-center text-sm text-ink-500">Loading checkout...</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-ink-900">Log in to checkout</h1>
        <Link href="/login" className="btn-primary mt-5">Log in</Link>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-ink-900">Nothing to checkout yet</h1>
        <p className="mt-2 text-sm text-ink-500">Add food from your favorite restaurant first.</p>
        <Link href="/restaurants" className="btn-primary mt-5">Browse Restaurants</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">Checkout</h1>
      <p className="mt-1 text-sm text-ink-500">Confirm your delivery address, payment method, and order details.</p>

      {error && (
        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* 1. Delivery Address */}
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink-900">
                <MapPin className="h-5 w-5 text-brand-500" /> 1. Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddr((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-500 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add New
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const active = addr.id === selectedAddressId;
                  return (
                    <button
                      type="button"
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`relative rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      {active && <CheckCircle2 className="absolute right-3 top-3 h-5 w-5 text-brand-500" />}
                      <p className="text-xs font-extrabold uppercase tracking-wider text-brand-600">{addr.label}</p>
                      <p className="mt-1 text-sm font-bold text-ink-900">{addr.street_address}</p>
                      <p className="text-xs text-ink-500">
                        {[addr.apartment, addr.city, addr.postal_code].filter(Boolean).join(', ')}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {showNewAddr && (
              <form onSubmit={handleSaveAddress} className="mt-5 grid gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2">
                <input
                  required
                  placeholder="Label (Home, Office, Hostel)"
                  value={newAddr.label}
                  onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                  className="input-field"
                />
                <input
                  required
                  placeholder="City"
                  value={newAddr.city}
                  onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                  className="input-field"
                />
                <input
                  required
                  placeholder="Street Address"
                  value={newAddr.street_address}
                  onChange={(e) => setNewAddr({ ...newAddr, street_address: e.target.value })}
                  className="input-field sm:col-span-2"
                />
                <input
                  placeholder="Apartment / Floor (Optional)"
                  value={newAddr.apartment}
                  onChange={(e) => setNewAddr({ ...newAddr, apartment: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Postal Code"
                  value={newAddr.postal_code}
                  onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Rider instructions (Optional)"
                  value={newAddr.delivery_instructions}
                  onChange={(e) => setNewAddr({ ...newAddr, delivery_instructions: e.target.value })}
                  className="input-field sm:col-span-2"
                />
                <div className="flex gap-2 sm:col-span-2">
                  <button type="submit" className="btn-primary !py-2">Save Address</button>
                  {addresses.length > 0 && (
                    <button type="button" onClick={() => setShowNewAddr(false)} className="btn-secondary !py-2">
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* 2. Payment Method */}
          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink-900">
              <Banknote className="h-5 w-5 text-brand-500" /> 2. Payment Method
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === 'COD'
                    ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
                <div>
                  <p className="text-sm font-extrabold text-ink-900">Cash on Delivery (COD)</p>
                  <p className="mt-0.5 text-xs text-ink-500">Pay with cash when your rider arrives.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('ONLINE_SIMULATED')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === 'ONLINE_SIMULATED'
                    ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
                <div>
                  <p className="text-sm font-extrabold text-ink-900">Demo Online Pay</p>
                  <p className="mt-0.5 text-xs text-ink-500">Simulated instant payment (no gateway credentials configured).</p>
                </div>
              </button>
            </div>
          </div>

          {/* 3. Contact & Notes */}
          <div className="card space-y-3 p-6">
            <h2 className="text-lg font-extrabold text-ink-900">3. Contact Phone &amp; Delivery Notes</h2>
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Contact phone number (e.g. +92-300-1234567)"
              className="input-field"
            />
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={280}
              placeholder="Any extra instructions for the restaurant or rider?"
              className="input-field resize-none"
            />
          </div>
        </div>

        {/* Summary */}
        <aside>
          <div className="card sticky top-24 p-6">
            <h2 className="text-lg font-extrabold text-ink-900">Your Order</h2>
            <p className="mt-1 text-xs font-semibold text-brand-600">{cart.restaurant?.name}</p>

            <div className="mt-4 max-h-56 space-y-2.5 overflow-y-auto border-y border-gray-100 py-3">
              {cart.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-ink-800">{item.quantity}× {item.name}</span>
                  <span className="shrink-0 font-bold">{formatCurrency(item.line_total)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 text-sm">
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
                <span>Service fee</span>
                <span className="font-semibold">{formatCurrency(cart.summary.service_fee)}</span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Est. Tax (5%)</span>
                <span className="font-semibold">{formatCurrency(cart.summary.tax_amount)}</span>
              </div>
              {cart.summary.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Promo ({cart.summary.promo_applied?.code})</span>
                  <span className="font-bold">− {formatCurrency(cart.summary.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-gray-200 pt-3 text-lg font-extrabold text-ink-900">
                <span>Total</span>
                <span>{formatCurrency(cart.summary.total_amount)}</span>
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={placing}
              className="btn-primary mt-5 w-full !py-3.5 text-base"
            >
              {placing ? 'Placing Order...' : `Place Order · ${formatCurrency(cart.summary.total_amount)}`}
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-ink-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Prices verified server-side for your protection
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
