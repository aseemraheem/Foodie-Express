import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Image, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../lib/api';
import { COLORS, formatCurrency } from '../lib/config';
import { useCart } from '../context/CartContext';

export function RestaurantDetailScreen({ route }: any) {
  const { id, branchId } = route.params;
  const { addToCart } = useCart();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [menu, setMenu] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest(`/restaurants/${id}`, { auth: false })
      .then((d) => {
        setRestaurant(d.restaurant);
        setMenu(d.menu || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <ActivityIndicator size="large" color={COLORS.brand} style={{ flex: 1 }} />;
  if (!restaurant) return <View style={styles.center}><Text>Restaurant not found.</Text></View>;

  const resolveImage = (url: string) =>
    url?.startsWith('http') ? url : 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80';

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: COLORS.bg }}
      data={menu}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={styles.hero}>
          <Image source={{ uri: resolveImage(restaurant.image_url) }} style={styles.banner} />
          <View style={{ padding: 16 }}>
            <Text style={styles.title}>{restaurant.name}</Text>
            <Text style={styles.desc}>{restaurant.description}</Text>
            <Text style={styles.meta}>
              ★ {Number(restaurant.rating).toFixed(1)} · {restaurant.delivery_time_min}–{restaurant.delivery_time_max} min · {formatCurrency(restaurant.delivery_fee)} delivery
            </Text>
          </View>
        </View>
      }
      contentContainerStyle={{ paddingBottom: 24 }}
      renderItem={({ item }) => (
        <View style={styles.itemCard}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemDesc} numberOfLines={2}>{item.description}</Text>
            <Text style={styles.itemPrice}>{formatCurrency(item.price)}</Text>
          </View>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Image source={{ uri: resolveImage(item.image_url) }} style={styles.itemImg} />
            <TouchableOpacity
              onPress={() => addToCart(item.id, 1, branchId)}
              style={styles.addBtn}
              disabled={!item.is_available}
            >
              <Ionicons name="add" size={16} color={COLORS.white} />
              <Text style={styles.addText}>{item.is_available ? 'Add' : 'Out'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { backgroundColor: COLORS.white, marginBottom: 12 },
  banner: { width: '100%', height: 200, backgroundColor: '#E5E7EB' },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.dark },
  desc: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  meta: { fontSize: 12, fontWeight: '700', color: COLORS.brand, marginTop: 8 },
  itemCard: {
    flexDirection: 'row', backgroundColor: COLORS.white, marginHorizontal: 14,
    marginBottom: 10, padding: 12, borderRadius: 14, elevation: 1,
  },
  itemName: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  itemDesc: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  itemPrice: { fontSize: 14, fontWeight: '800', color: COLORS.brand, marginTop: 8 },
  itemImg: { width: 72, height: 72, borderRadius: 12, backgroundColor: '#E5E7EB' },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.brand, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8, gap: 2 },
  addText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
});
