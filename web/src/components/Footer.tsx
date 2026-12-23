import Link from 'next/link';
import { BrandLogo } from './BrandLogo';
import { Mail, Phone, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 bg-ink-950 text-gray-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo dark />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-400">
              Craving smash burgers, wood-fired pizza, or royal dum biryani? Foodie Express delivers your favorite
              neighborhood kitchens straight to your doorstep with live order tracking.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-gray-400">
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-brand-400" /> Citywide Express Fleet</span>
              <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-brand-400" /> +92-300-EXPRESS</span>
              <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-brand-400" /> support@foodieexpress.app</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white">Explore</h4>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link href="/restaurants" className="hover:text-brand-400 transition">All Restaurants</Link></li>
              <li><Link href="/restaurants?category=burgers" className="hover:text-brand-400 transition">Burgers & Fries</Link></li>
              <li><Link href="/restaurants?category=pizza" className="hover:text-brand-400 transition">Wood-Fired Pizza</Link></li>
              <li><Link href="/restaurants?category=biryani" className="hover:text-brand-400 transition">Royal Biryani</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white">Account</h4>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link href="/orders" className="hover:text-brand-400 transition">Track Orders</Link></li>
              <li><Link href="/profile" className="hover:text-brand-400 transition">My Profile & Addresses</Link></li>
              <li><Link href="/cart" className="hover:text-brand-400 transition">View Cart</Link></li>
              <li><Link href="/admin" className="hover:text-brand-400 transition">Admin Console</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-gray-500 sm:flex-row">
          <p>© {new Date().getFullYear()} FOODIE EXPRESS. Original Software Engineering Platform.</p>
          <p>Powered by Next.js · Node.js Express · Lakebase PostgreSQL (Neon) · Expo Mobile</p>
        </div>
      </div>
    </footer>
  );
}
