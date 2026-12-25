'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { NotificationItem } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { formatDateTime } from '@/lib/format';

export function NotificationBell() {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{ notifications: NotificationItem[]; unread_count: number }>('/notifications');
      setItems(res.notifications || []);
      setUnread(res.unread_count || 0);
    } catch {
      // ignore background poll errors
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [user, load]);

  if (!user) return null;

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'PATCH' }).catch(() => {});
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnread(0);
  };

  const handleClick = async (n: NotificationItem) => {
    if (!n.is_read) {
      apiRequest(`/notifications/${n.id}/read`, { method: 'PATCH' }).catch(() => {});
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
    }
    setOpen(false);
    if (n.order_id) router.push(`/orders/${n.order_id}`);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white transition active:bg-white/25 md:h-10 md:w-10 md:border md:border-gray-200 md:bg-white md:text-ink-700 md:hover:border-brand-300 md:hover:bg-brand-50"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-ink-950 px-1 text-[10px] font-bold text-white md:h-5 md:min-w-[20px] md:bg-brand-500">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="fixed left-3 right-3 top-16 z-50 overflow-hidden rounded-2xl border border-gray-200 bg-white text-ink-900 shadow-2xl animate-pop-in md:absolute md:left-auto md:right-0 md:top-auto md:mt-2 md:w-80">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <span className="text-sm font-extrabold text-ink-900">Notifications</span>
              {unread > 0 && (
                <button
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
              {items.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-ink-500">No notifications yet.</p>
              ) : (
                items.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleClick(n)}
                    className={`block w-full px-4 py-3 text-left transition hover:bg-brand-50/60 ${
                      n.is_read ? 'bg-white' : 'bg-brand-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-extrabold text-ink-900">{n.title}</span>
                      {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-600">{n.message}</p>
                    <p className="mt-1 text-[10px] text-ink-400">{formatDateTime(n.created_at)}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
