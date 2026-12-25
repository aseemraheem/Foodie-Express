'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, ShoppingBag, ClipboardList, User } from 'lucide-react';
import { useCart } from '@/context/CartContext';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cart } = useCart();

  const items = [
    { href: '/', label: 'Home', icon: Home, active: pathname === '/' },
    { href: '/restaurants', label: 'Browse', icon: Search, active: pathname.startsWith('/restaurants') },
    { href: '/cart', label: 'Cart', icon: ShoppingBag, active: pathname === '/cart', badge: cart.item_count },
    { href: '/orders', label: 'Orders', icon: ClipboardList, active: pathname.startsWith('/orders') },
    { href: '/profile', label: 'Account', icon: User, active: pathname === '/profile' || pathname === '/login' || pathname === '/register' },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid h-16 grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
                item.active ? 'text-brand-500' : 'text-gray-500'
              }`}
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
