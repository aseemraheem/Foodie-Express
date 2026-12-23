'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardList, ArrowRight, Clock } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { OrderListItem } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDateTime, ORDER_STATUS_STYLE } from '@/lib/format';

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiRequest<{ orders: OrderListItem[] }>('/orders')
      .then((d) => setOrders(d.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading) return <div className="py-20 text-center text-sm text-ink-500">Loading orders...</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
          <ClipboardList className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-ink-900">Sign in to view your orders</h1>
        <Link href="/login" className="btn-primary mt-5">Log in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">My Orders</h1>
      <p className="mt-1 text-sm text-ink-500">Track active deliveries live or review your order history.</p>

      {loading ? (
        <div className="mt-6 space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-gray-200" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-gray-300 bg-white p-14 text-center">
          <ClipboardList className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-4 text-lg font-extrabold text-ink-900">No orders yet</h3>
          <p className="mt-1.5 text-sm text-ink-500">Your delicious deliveries will appear here once you order.</p>
          <Link href="/restaurants" className="btn-primary mt-6">
            Explore Restaurants <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((ord) => {
            const st = ORDER_STATUS_STYLE[ord.status] || ORDER_STATUS_STYLE.Pending;
            return (
              <Link
                key={ord.id}
                href={`/orders/${ord.id}`}
                className="card group flex flex-col gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-card sm:flex-row sm:items-center"
              >
                <img
                  src={ord.restaurant_image || '/images/rest-cafe.jpg'}
                  alt={ord.restaurant_name}
                  className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-brand-600">{ord.order_number}</span>
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.bg} ${st.text}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                      {ord.status}
                    </span>
                  </div>
                  <h3 className="mt-1 truncate text-lg font-extrabold text-ink-900 group-hover:text-brand-600">
                    {ord.restaurant_name}
                  </h3>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-ink-500">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(ord.created_at)} · {ord.item_count} items · {ord.payment_method === 'COD' ? 'Cash on Delivery' : 'Online (Demo)'}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:flex-col sm:items-end sm:gap-2">
                  <span className="text-lg font-extrabold text-ink-900">{formatCurrency(ord.total_amount)}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-500">
                    Track Order <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
