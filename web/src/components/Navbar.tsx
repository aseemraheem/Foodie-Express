'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShoppingBag,
  User as UserIcon,
  ShieldCheck,
  LogOut,
  MapPin,
  ChevronDown,
  Smartphone,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { NotificationBell } from './NotificationBell';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLocation } from '@/context/LocationContext';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { location, setPickerOpen } = useLocation();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-brand-600/15 bg-brand-500 text-white shadow-sm md:border-gray-100 md:bg-white/95 md:text-ink-900 md:backdrop-blur-md"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      {/* MOBILE HEADER (Compact Foodpanda-style delivery bar — zero overflow on 360px screens!) */}
      <div className="flex h-14 w-full items-center justify-between gap-2 px-3 md:hidden">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-xl py-1 text-left active:bg-white/10"
          aria-label="Change delivery location"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
            <MapPin className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-100">
              Delivering to
            </p>
            <div className="flex items-center gap-1">
              <span className="truncate text-[13px] font-extrabold text-white">
                {location.source === 'none' ? 'Select location' : location.displayLabel}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/90" />
            </div>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          <NotificationBell />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
            aria-label="Open cart"
          >
            <ShoppingBag className="h-4 w-4" />
            {cart.item_count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-ink-950 px-1 text-[10px] font-extrabold text-white">
                {cart.item_count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* DESKTOP / TABLET HEADER */}
      <div className="mx-auto hidden h-16 max-w-7xl items-center justify-between gap-3 px-6 md:flex lg:px-8">
        <div className="flex min-w-0 items-center gap-4 lg:gap-5">
          <BrandLogo />
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex max-w-[240px] items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 transition hover:bg-brand-100"
            title="Change delivery location"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-500" />
            <span className="truncate">
              {location.source === 'none' ? 'Select location' : location.displayLabel}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
          </button>
        </div>

        <nav className="flex items-center gap-1">
          <Link
            href="/"
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              pathname === '/' ? 'bg-brand-50 text-brand-600' : 'text-ink-600 hover:bg-gray-50 hover:text-ink-900'
            }`}
          >
            Home
          </Link>
          <Link
            href="/restaurants"
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              pathname.startsWith('/restaurants')
                ? 'bg-brand-50 text-brand-600'
                : 'text-ink-600 hover:bg-gray-50 hover:text-ink-900'
            }`}
          >
            Restaurants
          </Link>
          <Link
            href="/download"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              pathname.startsWith('/download')
                ? 'bg-brand-50 text-brand-600'
                : 'text-ink-600 hover:bg-gray-50 hover:text-ink-900'
            }`}
          >
            <Smartphone className="h-4 w-4 text-brand-500" />
            Get App
          </Link>
          {user && (
            <Link
              href="/orders"
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                pathname.startsWith('/orders')
                  ? 'bg-brand-50 text-brand-600'
                  : 'text-ink-600 hover:bg-gray-50 hover:text-ink-900'
              }`}
            >
              Orders
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                pathname.startsWith('/admin')
                  ? 'bg-ink-900 text-white'
                  : 'text-ink-900 hover:bg-gray-100'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-brand-500" />
              Admin
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <NotificationBell />

          <button
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-sm font-semibold text-ink-900 transition hover:border-brand-300 hover:bg-brand-50"
            aria-label="Open cart"
          >
            <ShoppingBag className="h-4 w-4 text-brand-500" />
            <span>Cart</span>
            {cart.item_count > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1.5 text-[11px] font-bold text-white">
                {cart.item_count}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/profile"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gray-100 px-3 text-sm font-semibold text-ink-900 transition hover:bg-gray-200"
              >
                <UserIcon className="h-4 w-4 text-brand-500" />
                <span className="hidden max-w-[100px] truncate lg:inline">
                  {user.full_name.split(' ')[0]}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-ink-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-700 transition hover:bg-gray-100"
              >
                Log in
              </Link>
              <Link href="/register" className="btn-primary !px-4 !py-2">
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
