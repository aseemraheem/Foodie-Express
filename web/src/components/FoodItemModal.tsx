'use client';

import React, { useState } from 'react';
import { X, Plus, Minus, Flame, Leaf, ShoppingBag } from 'lucide-react';
import type { FoodItem } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

interface Props {
  item: FoodItem;
  onClose: () => void;
}

export function FoodItemModal({ item, onClose }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();

  const handleAdd = async () => {
    if (!user) {
      onClose();
      router.push('/login');
      return;
    }
    setSubmitting(true);
    const ok = await addToCart(item.id, quantity, notes);
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl animate-pop-in">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-900 shadow backdrop-blur transition hover:bg-white"
          aria-label="Close item details"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="h-56 w-full overflow-hidden bg-gray-100">
          <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            {item.is_popular && (
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-600">
                Bestseller
              </span>
            )}
            {item.is_spicy && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600">
                <Flame className="h-3 w-3" /> Spicy
              </span>
            )}
            {item.is_vegetarian && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <Leaf className="h-3 w-3" /> Vegetarian
              </span>
            )}
          </div>

          <h2 className="mt-2.5 text-xl font-extrabold text-ink-900">{item.name}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{item.description}</p>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-extrabold text-brand-600">{formatCurrency(item.price)}</span>
            {item.original_price && item.original_price > item.price && (
              <span className="text-sm text-gray-400 line-through">{formatCurrency(item.original_price)}</span>
            )}
          </div>

          <div className="mt-5">
            <label className="text-xs font-bold uppercase tracking-wider text-ink-500">
              Special Instructions (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={250}
              placeholder="e.g., No onions, extra pink sauce, cut in half..."
              className="input-field mt-1.5 resize-none"
            />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-2 py-1.5">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-ink-800 shadow-sm hover:text-brand-600"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center text-sm font-extrabold">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-ink-800 shadow-sm hover:text-brand-600"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={handleAdd}
              disabled={!item.is_available || submitting}
              className="btn-primary flex-1 !py-3"
            >
              <ShoppingBag className="h-4 w-4" />
              {item.is_available
                ? submitting
                  ? 'Adding...'
                  : `Add · ${formatCurrency(item.price * quantity)}`
                : 'Currently Unavailable'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
