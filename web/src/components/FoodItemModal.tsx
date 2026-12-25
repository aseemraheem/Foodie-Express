'use client';

import React, { useMemo, useState } from 'react';
import { X, Plus, Minus, Flame, Leaf, ShoppingBag, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { FoodItem, SelectedCustomization } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

interface Props {
  item: FoodItem;
  branchId?: string | null;
  onClose: () => void;
}

export function FoodItemModal({ item, branchId, onClose }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Initialize default required single-choice options
  const [selections, setSelections] = useState<SelectedCustomization[]>(() => {
    const defaults: SelectedCustomization[] = [];
    for (const grp of item.customizations || []) {
      if (grp.is_required && grp.selection_type === 'single' && grp.options.length > 0) {
        defaults.push({
          group_name: grp.group_name,
          option_name: grp.options[0].name,
          price_delta: Number(grp.options[0].price_delta || 0),
        });
      }
    }
    return defaults;
  });

  const { addToCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();

  const customizationTotal = useMemo(
    () => selections.reduce((sum, s) => sum + Number(s.price_delta || 0), 0),
    [selections]
  );

  const unitPrice = Math.max(0, Number(item.price) + customizationTotal);
  const lineTotal = unitPrice * quantity;

  const isSelected = (groupName: string, optName: string) =>
    selections.some((s) => s.group_name === groupName && s.option_name === optName);

  const toggleOption = (groupName: string, type: 'single' | 'multiple', optName: string, delta: number) => {
    setSelections((prev) => {
      if (type === 'single') {
        const rest = prev.filter((s) => s.group_name !== groupName);
        return [...rest, { group_name: groupName, option_name: optName, price_delta: delta }];
      }
      const exists = prev.some((s) => s.group_name === groupName && s.option_name === optName);
      if (exists) return prev.filter((s) => !(s.group_name === groupName && s.option_name === optName));
      return [...prev, { group_name: groupName, option_name: optName, price_delta: delta }];
    });
  };

  const handleAdd = async () => {
    if (!user) {
      onClose();
      router.push('/login');
      return;
    }
    setSubmitting(true);
    const ok = await addToCart(item.id, quantity, notes, {
      branch_id: branchId || null,
      selected_customizations: selections,
    });
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl animate-pop-in">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-900 shadow backdrop-blur hover:bg-white"
          aria-label="Close item details"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="h-48 w-full shrink-0 overflow-hidden bg-gray-100">
          <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
        </div>

        <div className="flex-1 overflow-y-auto p-6">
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
            {item.is_verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                <ShieldCheck className="h-3 w-3" /> Verified Price
              </span>
            ) : item.price_note ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                <AlertTriangle className="h-3 w-3" /> Estimate
              </span>
            ) : null}
          </div>

          <h2 className="mt-2.5 text-xl font-extrabold text-ink-900">{item.name}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{item.description}</p>
          {item.price_note && (
            <p className="mt-1.5 text-[11px] font-semibold text-amber-700">Source note: {item.price_note}</p>
          )}

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-extrabold text-brand-600">{formatCurrency(item.price)}</span>
            {item.original_price && item.original_price > item.price && (
              <span className="text-sm text-gray-400 line-through">{formatCurrency(item.original_price)}</span>
            )}
          </div>

          {/* Customization Groups */}
          {(item.customizations || []).map((grp) => (
            <div key={grp.id} className="mt-5 rounded-2xl border border-gray-200 bg-gray-50/70 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-ink-900">{grp.group_name}</h3>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${grp.is_required ? 'bg-brand-50 text-brand-600' : 'bg-gray-200 text-gray-600'}`}>
                  {grp.is_required ? 'Required' : 'Optional'}
                </span>
              </div>
              <div className="mt-2.5 space-y-2">
                {grp.options.map((opt) => {
                  const checked = isSelected(grp.group_name, opt.name);
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => toggleOption(grp.group_name, grp.selection_type, opt.name, Number(opt.price_delta || 0))}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                        checked
                          ? 'border-brand-500 bg-brand-50 text-brand-700'
                          : 'border-gray-200 bg-white text-ink-800 hover:border-gray-300'
                      }`}
                    >
                      <span>{opt.name}</span>
                      <span className="text-ink-500">
                        {opt.price_delta === 0
                          ? 'Included'
                          : opt.price_delta > 0
                          ? `+ ${formatCurrency(opt.price_delta)}`
                          : `− ${formatCurrency(Math.abs(opt.price_delta))}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="mt-5">
            <label className="text-xs font-bold uppercase tracking-wider text-ink-500">
              Special Instructions (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={250}
              placeholder="e.g., Extra spicy, no onions, extra sauce..."
              className="input-field mt-1.5 resize-none"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t border-gray-100 bg-white p-4">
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
                : `Add · ${formatCurrency(lineTotal)}`
              : 'Currently Unavailable'}
          </button>
        </div>
      </div>
    </div>
  );
}
