'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, MapPin, Phone, Radio, Receipt, XCircle } from 'lucide-react';
import { apiRequest, createOrderStreamUrl } from '@/lib/api';
import type { OrderDetail } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { StatusStepper } from '@/components/StatusStepper';
import { formatCurrency, formatDateTime, formatTime, ORDER_STATUS_STYLE } from '@/lib/format';

export default function OrderTrackingPage() {
  const params = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    apiRequest<{ order: OrderDetail }>(`/orders/${params.id}`)
      .then((d) => {
        if (!cancelled) setOrder(d.order);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // Live SSE connection + reliable polling fallback for serverless hosts (Vercel)
    const fetchLatest = () => {
      apiRequest<{ order: OrderDetail }>(`/orders/${params.id}`)
        .then((d) => {
          if (!cancelled) setOrder(d.order);
        })
        .catch(() => {});
    };
    const poll = setInterval(fetchLatest, 10000);

    const es = new EventSource(createOrderStreamUrl(params.id));
    es.onopen = () => setLiveConnected(true);
    es.addEventListener('order_update', (e) => {
      try {
        const updated = JSON.parse((e as MessageEvent).data) as OrderDetail;
        setOrder(updated);
      } catch {
        // ignore malformed event
      }
    });
    es.onerror = () => setLiveConnected(false);

    return () => {
      cancelled = true;
      clearInterval(poll);
      es.close();
    };
  }, [user, params.id]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await apiRequest<{ order: OrderDetail }>(`/orders/${order.id}/cancel`, {
        method: 'POST',
      });
      setOrder(res.order);
      showToast('Order cancelled.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel order.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (authLoading || loading) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-ink-500">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-ink-900">Order not found</h1>
        <Link href="/orders" className="btn-primary mt-5">Back to My Orders</Link>
      </div>
    );
  }

  const st = ORDER_STATUS_STYLE[order.status] || ORDER_STATUS_STYLE.Pending;
  const canCancel = ['Pending', 'Confirmed'].includes(order.status);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/orders" className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-600 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Back to My Orders
        </Link>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          <Radio className={`h-3.5 w-3.5 ${liveConnected ? 'animate-pulse text-emerald-500' : 'text-gray-400'}`} />
          {liveConnected ? 'Live Updates Active' : 'Connecting...'}
        </div>
      </div>

      {/* Header card */}
      <div className="card mt-4 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-brand-600">{order.order_number}</span>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold ${st.bg} ${st.text}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                {order.status}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-ink-900">{order.restaurant_name}</h1>
            <p className="mt-0.5 text-xs text-ink-500">
              Placed on {formatDateTime(order.created_at)}
              {order.estimated_delivery_at && order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                <> · Est. arrival ~{formatTime(order.estimated_delivery_at)}</>
              )}
            </p>
          </div>
          {canCancel && (
            <button onClick={handleCancel} disabled={cancelling} className="btn-secondary !border-rose-200 !text-rose-600 hover:!bg-rose-50">
              <XCircle className="h-4 w-4" />
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>

        <div className="mt-6">
          <StatusStepper status={order.status} rejectionReason={order.rejection_reason} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Items & Timeline */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink-900">
              <Receipt className="h-5 w-5 text-brand-500" /> Order Items
            </h2>
            <div className="mt-4 divide-y divide-gray-100">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3">
                  <img
                    src={item.item_image_snapshot || '/images/rest-cafe.jpg'}
                    alt={item.item_name_snapshot}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink-900">
                      {item.quantity}× {item.item_name_snapshot}
                    </p>
                    <p className="text-xs text-ink-500">{formatCurrency(item.unit_price + (item.customization_price || 0))} each</p>
                    {(item.selected_customizations || []).length > 0 && (
                      <p className="text-xs text-ink-500">
                        Options: {item.selected_customizations!.map((c) => c.option_name).join(', ')}
                      </p>
                    )}
                    {item.special_instructions && (
                      <p className="text-xs text-brand-600">Note: {item.special_instructions}</p>
                    )}
                  </div>
                  <span className="text-sm font-extrabold text-ink-900">{formatCurrency(item.line_total)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-extrabold text-ink-900">Status Timeline</h2>
            <ol className="mt-4 space-y-4 border-l-2 border-brand-100 pl-5">
              {order.status_history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[25px] top-1 h-3 w-3 rounded-full border-2 border-white bg-brand-500 shadow" />
                  <p className="text-sm font-extrabold text-ink-900">{h.status}</p>
                  <p className="text-xs text-ink-600">{h.note}</p>
                  <p className="mt-0.5 text-[11px] text-ink-400">{formatDateTime(h.created_at)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Receipt & Delivery info */}
        <aside className="space-y-6">
          <div className="card p-6">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-ink-900">
              <MapPin className="h-4 w-4 text-brand-500" /> Delivery Address
            </h3>
            <p className="mt-2 text-sm font-bold text-ink-900">{order.delivery_address_snapshot?.label}</p>
            <p className="text-xs text-ink-600">{order.delivery_address_snapshot?.street_address}</p>
            <p className="text-xs text-ink-500">
              {[
                order.delivery_address_snapshot?.apartment,
                order.delivery_address_snapshot?.city,
                order.delivery_address_snapshot?.postal_code,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
            {order.restaurant_phone && (
              <p className="mt-3 flex items-center gap-1.5 border-t border-gray-100 pt-3 text-xs font-semibold text-ink-600">
                <Phone className="h-3.5 w-3.5 text-brand-500" /> Kitchen: {order.restaurant_phone}
              </p>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-base font-extrabold text-ink-900">Payment Summary</h3>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-ink-600">
                <span>Subtotal</span><span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Delivery</span><span>{order.delivery_fee === 0 ? 'Free' : formatCurrency(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Service Fee</span><span>{formatCurrency(order.service_fee)}</span>
              </div>
              {Number(order.tax_amount || 0) > 0 && (
                <div className="flex justify-between text-ink-600">
                  <span>Est. Tax (5%)</span><span>{formatCurrency(order.tax_amount)}</span>
                </div>
              )}
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span><span>− {formatCurrency(order.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-gray-200 pt-2.5 text-base font-extrabold text-ink-900">
                <span>Total</span><span>{formatCurrency(order.total_amount)}</span>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-gray-50 p-3 text-xs">
              <p className="font-bold text-ink-900">
                {order.payment_method === 'COD' ? 'Cash on Delivery' : 'Online Payment (Demo)'}
              </p>
              <p className="text-ink-500">Status: <strong>{order.payment_status}</strong></p>
              {order.transaction_ref && <p className="text-ink-400">Ref: {order.transaction_ref}</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
