import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { COLORS, formatCurrency } from '../lib/config';

export function OrdersScreen() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{ orders: any[] }>('/orders');
      setOrders(res.orders || []);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 10000); // Live polling fallback on mobile
    return () => clearInterval(interval);
  }, [load]);

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.dark }}>Log in to track your orders</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: COLORS.bg }}
      data={orders}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      ListEmptyComponent={
        <Text style={{ textAlign: 'center', color: COLORS.muted, marginTop: 40 }}>No orders placed yet.</Text>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.orderNo}>{item.order_number}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.status}</Text>
            </View>
          </View>
          <Text style={styles.restName}>{item.restaurant_name}</Text>
          <View style={[styles.row, { marginTop: 8 }]}>
            <Text style={styles.meta}>{item.item_count} items · {item.payment_method}</Text>
            <Text style={styles.total}>{formatCurrency(item.total_amount)}</Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  card: { backgroundColor: COLORS.white, padding: 16, borderRadius: 16, elevation: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNo: { fontSize: 12, fontWeight: '800', color: COLORS.brand },
  badge: { backgroundColor: COLORS.brandSoft, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '800', color: COLORS.brandDark },
  restName: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginTop: 6 },
  meta: { fontSize: 12, color: COLORS.muted },
  total: { fontSize: 15, fontWeight: '900', color: COLORS.dark },
});
