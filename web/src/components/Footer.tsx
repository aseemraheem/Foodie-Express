import Link from 'next/link';
import { BrandLogo } from './BrandLogo';
import { Mail, Phone, MapPin, Code2 } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 bg-ink-950 text-gray-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo dark />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-400">
              Location-based food delivery platform featuring real GPS nearby restaurant discovery, interactive
              OpenStreetMap view, complete menus, live order tracking, and a role-protected owner admin console.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-gray-400">
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-brand-400" /> All Across Pakistan (Live GPS)</span>
              <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-brand-400" /> aseemraheem10@gmail.com</span>
              <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-brand-400" /> Installable Mobile App</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white">Explore</h4>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link href="/restaurants" className="hover:text-brand-400 transition">Explore Map</Link></li>
              <li><Link href="/restaurants?category=biryani" className="hover:text-brand-400 transition">Biryani &amp; Pulao</Link></li>
              <li><Link href="/restaurants?category=bbq-grill" className="hover:text-brand-400 transition">BBQ &amp; Grills</Link></li>
              <li><Link href="/download" className="text-emerald-400 font-semibold hover:text-emerald-300 transition">Download Mobile App</Link></li>
              <li><Link href="/about" className="inline-flex items-center gap-1 text-brand-300 hover:text-brand-400 transition"><Code2 className="h-3.5 w-3.5" /> About &amp; Credits</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white">Account</h4>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link href="/orders" className="hover:text-brand-400 transition">Track Orders</Link></li>
              <li><Link href="/profile" className="hover:text-brand-400 transition">My Profile &amp; Addresses</Link></li>
              <li><Link href="/cart" className="hover:text-brand-400 transition">View Cart</Link></li>
              <li><Link href="/admin/login" className="hover:text-brand-400 transition">Owner Admin Portal</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-gray-500 sm:flex-row">
          <p>© {new Date().getFullYear()} FOODIE EXPRESS · Designed &amp; Developed by <strong className="text-white">Aseem Raheem</strong></p>
          <p>Next.js 15 · Node.js Express · Neon PostgreSQL · Leaflet OSM · Expo Android</p>
        </div>
      </div>
    </footer>
  );
}
