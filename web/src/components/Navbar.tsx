'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShoppingBag,
  User as UserIcon,
  ShieldCheck,
  LogOut,
  ClipboardList,
  Search,
  MapPin,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { cart, setDrawerOpen } = useCart();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <BrandLogo />
          <div className="hidden items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-600 lg:flex">
            <MapPin className="h-3.5 w-3.5" />
            <span>Delivering Now · 25 min avg</span>
          </div>
        </div>

        <nav className="hidden items-center gap-1 md:flex">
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
          {user && (
            <Link
              href="/orders"
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                pathname.startsWith('/orders')
                  ? 'bg-brand-50 text-brand-600'
                  : 'text-ink-600 hover:bg-gray-50 hover:text-ink-900'
              }`}
            >
              My Orders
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

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/restaurants"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-ink-600 transition hover:bg-gray-50 md:hidden"
            aria-label="Search restaurants"
          >
            <Search className="h-4 w-4" />
          </Link>

          <button
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-sm font-semibold text-ink-900 transition hover:border-brand-300 hover:bg-brand-50"
            aria-label="Open cart"
          >
            <ShoppingBag className="h-4 w-4 text-brand-500" />
            <span className="hidden sm:inline">Cart</span>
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
                <span className="hidden max-w-[110px] truncate lg:inline">
                  {user.full_name.split(' ')[0]}
                </span>
              </Link>
              <Link
                href="/orders"
                className="hidden h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-ink-600 transition hover:bg-gray-50 sm:flex md:hidden"
                title="Orders"
              >
                <ClipboardList className="h-4 w-4" />
              </Link>
              <button
                onClick={handleLogout}
                className="hidden h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-ink-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:flex"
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
                className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-700 transition hover:bg-gray-100 sm:inline-flex"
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
