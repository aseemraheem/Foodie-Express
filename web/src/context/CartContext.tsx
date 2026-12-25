'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import type { CartState, SelectedCustomization } from '@/lib/types';
import { useAuth } from './AuthContext';
import { useLocation } from './LocationContext';
import { useToast } from './ToastContext';

const EMPTY_CART: CartState = {
  items: [],
  restaurant: null,
  item_count: 0,
  summary: {
    subtotal: 0,
    delivery_fee: 0,
    service_fee: 0,
    tax_amount: 0,
    discount_amount: 0,
    total_amount: 0,
    promo_applied: null,
    promo_error: null,
    free_delivery_threshold: 3500,
  },
};

interface PendingReplace {
  food_item_id: string;
  branch_id?: string | null;
  quantity: number;
  special_instructions?: string;
  selected_customizations?: SelectedCustomization[];
  current_restaurant: string;
  new_restaurant: string;
}

interface CartContextValue {
  cart: CartState;
  loading: boolean;
  drawerOpen: boolean;
  promoCode: string;
  setDrawerOpen: (open: boolean) => void;
  refreshCart: (promo?: string) => Promise<void>;
  addToCart: (
    foodItemId: string,
    quantity?: number,
    specialInstructions?: string,
    opts?: { branch_id?: string | null; selected_customizations?: SelectedCustomization[]; replace_cart?: boolean }
  ) => Promise<boolean>;
  updateQuantity: (cartItemId: string, quantity: number) => Promise<void>;
  removeItem: (cartItemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  applyPromo: (code: string) => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { location } = useLocation();
  const { showToast } = useToast();
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [pendingReplace, setPendingReplace] = useState<PendingReplace | null>(null);

  const refreshCart = useCallback(
    async (promo?: string) => {
      if (!user) {
        setCart(EMPTY_CART);
        return;
      }
      const activePromo = promo !== undefined ? promo : promoCode;
      try {
        setLoading(true);
        const qs = new URLSearchParams();
        if (activePromo) qs.set('promo', activePromo);
        if (location.lat != null && location.lng != null) {
          qs.set('lat', String(location.lat));
          qs.set('lng', String(location.lng));
        }
        const queryStr = qs.toString();
        const data = await apiRequest<CartState>(`/cart${queryStr ? `?${queryStr}` : ''}`);
        setCart(data);
      } catch {
        // ignore background error
      } finally {
        setLoading(false);
      }
    },
    [user, promoCode, location.lat, location.lng]
  );

  useEffect(() => {
    if (user) refreshCart();
    else {
      setCart(EMPTY_CART);
      setPromoCode('');
    }
  }, [user, location.lat, location.lng, refreshCart]);

  const addToCart = useCallback(
    async (
      foodItemId: string,
      quantity = 1,
      specialInstructions = '',
      opts?: { branch_id?: string | null; selected_customizations?: SelectedCustomization[]; replace_cart?: boolean }
    ): Promise<boolean> => {
      if (!user) {
        showToast('Please log in to add items to your cart.', 'info');
        return false;
      }
      try {
        const data = await apiRequest<CartState>('/cart/items', {
          method: 'POST',
          body: JSON.stringify({
            food_item_id: foodItemId,
            branch_id: opts?.branch_id || null,
            quantity,
            special_instructions: specialInstructions,
            selected_customizations: opts?.selected_customizations || [],
            replace_cart: Boolean(opts?.replace_cart),
          }),
        });
        setCart(data);
        showToast('Added to cart!', 'success');
        return true;
      } catch (err) {
        if (err instanceof ApiError && err.code === 'DIFFERENT_RESTAURANT') {
          const payload = err.data as { current_restaurant: string; new_restaurant: string };
          setPendingReplace({
            food_item_id: foodItemId,
            branch_id: opts?.branch_id,
            quantity,
            special_instructions: specialInstructions,
            selected_customizations: opts?.selected_customizations,
            current_restaurant: payload.current_restaurant,
            new_restaurant: payload.new_restaurant,
          });
          return false;
        }
        showToast(err instanceof Error ? err.message : 'Could not add item to cart.', 'error');
        return false;
      }
    },
    [user, showToast]
  );

  const confirmReplaceCart = async () => {
    if (!pendingReplace) return;
    const p = pendingReplace;
    setPendingReplace(null);
    await addToCart(p.food_item_id, p.quantity, p.special_instructions, {
      branch_id: p.branch_id,
      selected_customizations: p.selected_customizations,
      replace_cart: true,
    });
  };

  const updateQuantity = useCallback(async (cartItemId: string, quantity: number) => {
    try {
      const data = await apiRequest<CartState>(`/cart/items/${cartItemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      setCart(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update quantity.', 'error');
    }
  }, [showToast]);

  const removeItem = useCallback(async (cartItemId: string) => {
    try {
      const data = await apiRequest<CartState>(`/cart/items/${cartItemId}`, { method: 'DELETE' });
      setCart(data);
      showToast('Item removed from cart.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove item.', 'error');
    }
  }, [showToast]);

  const clearCart = useCallback(async () => {
    try {
      const data = await apiRequest<CartState>('/cart', { method: 'DELETE' });
      setCart(data);
      setPromoCode('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to clear cart.', 'error');
    }
  }, [showToast]);

  const applyPromo = useCallback(async (code: string) => {
    setPromoCode(code);
    await refreshCart(code);
  }, [refreshCart]);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        promoCode,
        setDrawerOpen,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        applyPromo,
      }}
    >
      {children}
      {pendingReplace && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-pop-in">
            <h3 className="text-lg font-bold text-ink-900">Start a new basket?</h3>
            <p className="mt-2 text-sm text-ink-600">
              Your cart currently contains items from{' '}
              <span className="font-semibold text-ink-900">{pendingReplace.current_restaurant}</span>. Would you like to
              replace it with items from{' '}
              <span className="font-semibold text-brand-500">{pendingReplace.new_restaurant}</span>?
            </p>
            <div className="mt-5 flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setPendingReplace(null)}>
                Keep Current
              </button>
              <button className="btn-primary flex-1" onClick={confirmReplaceCart}>
                Replace Basket
              </button>
            </div>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
