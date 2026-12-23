import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../lib/api';
import { COLORS, formatCurrency } from '../lib/config';

export function HomeScreen({ navigation }: any) {
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (q = search, cat = selectedCat) => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (cat !== 'all') params.set('category', cat);
      const [cRes, rRes] = await Promise.all([
        apiRequest('/categories', { auth: false }),
        apiRequest(`/restaurants?${params.toString()}`, { auth: false }),
      ]);
      setCategories(cRes.categories || []);
      setRestaurants(rRes.restaurants || []);
    } catch {
      // show empty state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, [selectedCat]);

  const resolveImage = (url: string) =>
    url?.startsWith('http') ? url : 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>
          FOODIE<Text style={{ color: COLORS.brand }}>EXPRESS</Text>
        </Text>
        <Text style={styles.subtitle}>Delivering hot meals in ~25 min</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.brand} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => load(search, selectedCat)}
            placeholder="Search burgers, pizza, biryani..."
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
          />
          {search ? (
            <TouchableOpacity onPress={() => { setSearch(''); load('', selectedCat); }}>
              <Ionicons name="close-circle" size={18} color={COLORS.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <View style={{ paddingVertical: 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          <TouchableOpacity
            onPress={() => setSelectedCat('all')}
            style={[styles.chip, selectedCat === 'all' && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCat === 'all' && { color: COLORS.white }]}>All</Text>
          </TouchableOpacity>
          {categories.map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => setSelectedCat(c.slug)}
              style={[styles.chip, selectedCat === c.slug && styles.chipActive]}
            >
              <Text style={[styles.chipText, selectedCat === c.slug && { color: COLORS.white }]}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={restaurants}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          contentContainerStyle={{ padding: 16, gap: 14 }}
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', color: COLORS.muted, marginTop: 32 }}>
              No restaurants found. Pull down to refresh.
            </Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('RestaurantDetail', { id: item.slug || item.id, name: item.name })}
            >
              <Image source={{ uri: resolveImage(item.image_url) }} style={styles.cardImage} />
              <View style={styles.cardBody}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={12} color="#D97706" />
                    <Text style={styles.ratingText}>{Number(item.rating).toFixed(1)}</Text>
                  </View>
                </View>
                <Text style={styles.cuisine}>{item.cuisine_type}</Text>
                <View style={[styles.rowBetween, { marginTop: 8 }]}>
                  <Text style={styles.meta}>
                    {item.delivery_time_min}–{item.delivery_time_max} min · {formatCurrency(item.delivery_fee)} fee
                  </Text>
                  <Text style={[styles.openBadge, { color: item.is_open ? COLORS.success : COLORS.danger }]}>
                    {item.is_open ? 'Open' : 'Closed'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { backgroundColor: COLORS.dark, paddingTop: 50, paddingHorizontal: 16, paddingBottom: 16 },
  brand: { fontSize: 22, fontWeight: '900', color: COLORS.white, letterSpacing: -0.5 },
  subtitle: { fontSize: 12, color: '#D1D5DB', marginTop: 2 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginTop: 12, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.dark },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  card: { backgroundColor: COLORS.white, borderRadius: 16, overflow: 'hidden', elevation: 2 },
  cardImage: { width: '100%', height: 165, backgroundColor: '#E5E7EB' },
  cardBody: { padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark, flex: 1, marginRight: 8 },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FEF3C7', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  ratingText: { fontSize: 12, fontWeight: '800', color: '#B45309' },
  cuisine: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  meta: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  openBadge: { fontSize: 12, fontWeight: '800' },
});
