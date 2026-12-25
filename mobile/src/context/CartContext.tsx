import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { apiRequest } from '../lib/api';
import { useAuth } from './AuthContext';

export interface MobileCart {
  items: any[];
  restaurant: any | null;
  item_count: number;
  summary: {
    subtotal: number;
    delivery_fee: number;
    service_fee: number;
    discount_amount: number;
    total_amount: number;
  };
}

const EMPTY: MobileCart = {
  items: [],
  restaurant: null,
  item_count: 0,
  summary: { subtotal: 0, delivery_fee: 0, service_fee: 0, discount_amount: 0, total_amount: 0 },
};

interface CartCtx {
  cart: MobileCart;
  refreshCart: () => Promise<void>;
  addToCart: (foodItemId: string, quantity?: number, branchId?: string | null) => Promise<void>;
  updateQuantity: (cartItemId: string, quantity: number) => Promise<void>;
}

const CartContext = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<MobileCart>(EMPTY);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY);
      return;
    }
    try {
      const data = await apiRequest<MobileCart>('/cart');
      setCart(data);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(async (food_item_id: string, quantity = 1, branch_id?: string | null) => {
    if (!user) {
      Alert.alert('Sign in required', 'Please log in from the Profile tab to add items.');
      return;
    }
    try {
      const data = await apiRequest<MobileCart>('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ food_item_id, quantity, branch_id: branch_id || null }),
      });
      setCart(data);
      Alert.alert('Added!', 'Item added to your Foodie Express basket.');
    } catch (err: any) {
      Alert.alert('Could not add', err?.message || 'Try again.');
    }
  }, [user]);

  const updateQuantity = useCallback(async (id: string, quantity: number) => {
    try {
      const data = await apiRequest<MobileCart>(`/cart/items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      setCart(data);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not update item.');
    }
  }, []);

  return (
    <CartContext.Provider value={{ cart, refreshCart, addToCart, updateQuantity }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be inside CartProvider');
  return ctx;
}
