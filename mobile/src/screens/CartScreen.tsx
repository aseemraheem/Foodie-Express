import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { COLORS, formatCurrency } from '../lib/config';

export function CartScreen({ navigation }: any) {
  const { user } = useAuth();
  const { cart, updateQuantity, refreshCart } = useCart();
  const [placing, setPlacing] = useState(false);

  const handleCheckout = async () => {
    if (!user) {
      navigation.navigate('Profile');
      return;
    }
    setPlacing(true);
    try {
      const addrRes = await apiRequest<{ addresses: any[] }>('/addresses');
      let addrId = addrRes.addresses?.[0]?.id;
      if (!addrId) {
        const created = await apiRequest<{ address: any }>('/addresses', {
          method: 'POST',
          body: JSON.stringify({
            label: 'Home',
            street_address: 'Default Delivery Address',
            city: 'Lahore',
            is_default: true,
          }),
        });
        addrId = created.address.id;
      }
      const orderRes = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({ address_id: addrId, payment_method: 'COD' }),
      });
      await refreshCart();
      Alert.alert('Order Placed!', `Order ${orderRes.order.order_number} confirmed with Cash on Delivery.`);
      navigation.navigate('Orders');
    } catch (err: any) {
      Alert.alert('Checkout Failed', err?.message || 'Unable to place order.');
    } finally {
      setPlacing(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Ionicons name="bag-handle-outline" size={54} color={COLORS.muted} />
        <Text style={styles.emptyTitle}>Sign in to view your cart</Text>
      </View>
    );
  }

  if (cart.items.length === 0) {
    return (
      <View style={styles.center}>
        <Ionicons name="cart-outline" size={54} color={COLORS.muted} />
        <Text style={styles.emptyTitle}>Your basket is empty</Text>
        <Text style={styles.emptySub}>Add tasty dishes from the Home tab.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <FlatList
        data={cart.items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.price}>{formatCurrency(item.line_total)}</Text>
            </View>
            <View style={styles.qtyBox}>
              <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity - 1)} style={styles.qBtn}>
                <Ionicons name="remove" size={16} color={COLORS.dark} />
              </TouchableOpacity>
              <Text style={styles.qty}>{item.quantity}</Text>
              <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity + 1)} style={styles.qBtn}>
                <Ionicons name="add" size={16} color={COLORS.dark} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.sumRow}><Text style={styles.muted}>Subtotal</Text><Text style={styles.bold}>{formatCurrency(cart.summary.subtotal)}</Text></View>
        <View style={styles.sumRow}><Text style={styles.muted}>Delivery Fee</Text><Text style={styles.bold}>{formatCurrency(cart.summary.delivery_fee)}</Text></View>
        <View style={styles.sumRow}><Text style={styles.muted}>Service Fee</Text><Text style={styles.bold}>{formatCurrency(cart.summary.service_fee)}</Text></View>
        <View style={[styles.sumRow, { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: COLORS.border }]}>
          <Text style={{ fontSize: 16, fontWeight: '900' }}>Total</Text>
          <Text style={{ fontSize: 16, fontWeight: '900', color: COLORS.brand }}>{formatCurrency(cart.summary.total_amount)}</Text>
        </View>
        <TouchableOpacity onPress={handleCheckout} disabled={placing} style={styles.cta}>
          <Text style={styles.ctaText}>{placing ? 'Placing Order...' : 'Place COD Order'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: COLORS.bg },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginTop: 12 },
  emptySub: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 14, borderRadius: 14 },
  name: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  price: { fontSize: 13, fontWeight: '700', color: COLORS.brand, marginTop: 4 },
  qtyBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.bg, padding: 4, borderRadius: 10 },
  qBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center' },
  qty: { fontSize: 14, fontWeight: '800', minWidth: 18, textAlign: 'center' },
  footer: { backgroundColor: COLORS.white, padding: 18, borderTopWidth: 1, borderColor: COLORS.border },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  muted: { color: COLORS.muted, fontSize: 13 },
  bold: { fontWeight: '700', fontSize: 13, color: COLORS.dark },
  cta: { backgroundColor: COLORS.brand, borderRadius: 14, paddingVertical: 14, marginTop: 14, alignItems: 'center' },
  ctaText: { color: COLORS.white, fontSize: 15, fontWeight: '900' },
});
