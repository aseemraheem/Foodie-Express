import Link from 'next/link';
import { UtensilsCrossed } from 'lucide-react';

export function BrandLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-pink transition-transform duration-200 group-hover:scale-105">
        <UtensilsCrossed className="h-5 w-5" />
      </div>
      <div className="leading-none">
        <span className={`text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink-900'}`}>
          FOODIE<span className="text-brand-500">EXPRESS</span>
        </span>
      </div>
    </Link>
  );
}
