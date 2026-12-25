import React, { useCallback, useEffect, useState } from 'react';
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
  Alert,
  Linking,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../lib/api';
import { COLORS, formatCurrency, formatDistance } from '../lib/config';
import { useCart } from '../context/CartContext';

const RADIUS_OPTIONS: { label: string; value: number | null }[] = [
  { label: '≤ 3 km', value: 3 },
  { label: '≤ 5 km', value: 5 },
  { label: '≤ 10 km', value: 10 },
  { label: '≤ 20 km', value: 20 },
  { label: 'All', value: null },
];

export function HomeScreen({ navigation }: any) {
  const { addToCart } = useCart();
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [radiusKm, setRadiusKm] = useState<number | null>(5);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('All Pakistan · Tap GPS for nearby');
  const [detecting, setDetecting] = useState(false);

  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [closestKm, setClosestKm] = useState<number | null>(null);
  const [expandedMenuId, setExpandedMenuId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const detectGps = useCallback(async () => {
    setDetecting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Needed',
          'Allow GPS access to automatically discover nearest restaurants within 3 km and 5 km.'
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setCoords({ lat, lng });

      try {
        const rev = await apiRequest(`/locations/reverse?lat=${lat}&lng=${lng}`, { auth: false });
        const label = rev.neighborhood
          ? `${rev.neighborhood}, ${rev.supported_city_match || rev.city}`
          : rev.supported_city_match || rev.city;
        setLocationLabel(label);
      } catch {
        setLocationLabel(`${lat.toFixed(3)}, ${lng.toFixed(3)}`);
      }
    } catch {
      Alert.alert('GPS Error', 'Could not fetch GPS position. Showing all available kitchens.');
    } finally {
      setDetecting(false);
    }
  }, []);

  const load = useCallback(
    async (q = search, cat = selectedCat, c = coords, r = radiusKm) => {
      try {
        const params = new URLSearchParams({ include_menu: 'true', sort: 'nearest' });
        if (q.trim()) params.set('search', q.trim());
        if (cat !== 'all') params.set('category', cat);
        if (c) {
          params.set('lat', String(c.lat));
          params.set('lng', String(c.lng));
          if (r) params.set('radius_km', String(r));
        }
        const [cRes, rRes] = await Promise.all([
          apiRequest('/categories', { auth: false }),
          apiRequest(`/restaurants?${params.toString()}`, { auth: false }),
        ]);
        setCategories(cRes.categories || []);
        setRestaurants(rRes.restaurants || []);
        setClosestKm(rRes.closest_distance_km ?? null);
      } catch {
        // leave current state
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, selectedCat, coords, radiusKm]
  );

  useEffect(() => {
    load();
  }, [selectedCat, coords, radiusKm]);

  const resolveImage = (url: string) =>
    url?.startsWith('http')
      ? url
      : 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.rowBetween}>
          <Text style={styles.brand}>
            FOODIE<Text style={{ color: COLORS.brand }}>EXPRESS</Text>
          </Text>
          <TouchableOpacity onPress={detectGps} style={styles.gpsBtn} disabled={detecting}>
            <Ionicons name="locate" size={14} color={COLORS.white} />
            <Text style={styles.gpsBtnText}>{detecting ? 'Locating...' : 'GPS'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.locText} numberOfLines={1}>
          <Ionicons name="location" size={12} color={COLORS.brand} /> {locationLabel}
        </Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.brand} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => load(search)}
            placeholder="Search restaurants, Biryani, BBQ, Pizza, city..."
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
          />
          {search ? (
            <TouchableOpacity onPress={() => { setSearch(''); load(''); }}>
              <Ionicons name="close-circle" size={18} color={COLORS.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Distance Radius Filter Bar */}
      <View style={{ paddingTop: 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {RADIUS_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={String(opt.value)}
              onPress={() => setRadiusKm(opt.value)}
              style={[styles.radChip, radiusKm === opt.value && styles.radChipActive]}
            >
              <Text style={[styles.radText, radiusKm === opt.value && { color: COLORS.white }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Category Strip */}
      <View style={{ paddingVertical: 8 }}>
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
            <View style={{ alignItems: 'center', marginTop: 30, paddingHorizontal: 20 }}>
              <Text style={{ textAlign: 'center', fontWeight: '800', fontSize: 15, color: COLORS.dark }}>
                No restaurants within {radiusKm || 'selected'} km
              </Text>
              {closestKm != null && (
                <Text style={{ textAlign: 'center', color: COLORS.muted, marginTop: 6 }}>
                  Nearest branch is {closestKm.toFixed(1)} km away.
                </Text>
              )}
              <TouchableOpacity onPress={() => setRadiusKm(null)} style={[styles.gpsBtn, { marginTop: 14, paddingHorizontal: 18, paddingVertical: 10 }]}>
                <Text style={styles.gpsBtnText}>Show All Nearest</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const isExpanded = expandedMenuId === item.id;
            const isOsm = item.source === 'osm_live';
            const inlineMenu = item.menu || [];
            const lat = item.branch?.latitude;
            const lng = item.branch?.longitude;
            const openOsmOrDirections = () => {
              const target =
                item.source_url ||
                (lat != null && lng != null
                  ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
                  : null);
              if (target) {
                Linking.openURL(target).catch(() =>
                  Alert.alert(item.name, item.address || 'Real location mapped via OpenStreetMap.')
                );
              } else {
                Alert.alert(item.name, `${item.address || ''}\n\nLive OpenStreetMap place — menu pending owner onboarding.`);
              }
            };
            return (
              <View style={styles.card}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() =>
                    isOsm
                      ? openOsmOrDirections()
                      : navigation.navigate('RestaurantDetail', { id: item.slug || item.id, name: item.name, branchId: item.branch?.id })
                  }
                >
                  <Image source={{ uri: resolveImage(item.image_url) }} style={styles.cardImage} />
                  <View style={styles.cardBody}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                      {item.distance_km != null && (
                        <View style={styles.distBadge}>
                          <Text style={styles.distText}>{formatDistance(item.distance_km)}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.cuisine}>{item.cuisine_type}</Text>
                    {item.branch?.branch_name ? (
                      <Text style={styles.branchText}>
                        {isOsm ? 'Live Map · OSM · ' : ''}
                        {item.branch.branch_name} · {item.branch.city}
                      </Text>
                    ) : null}
                    <View style={[styles.rowBetween, { marginTop: 8 }]}>
                      <Text style={styles.meta}>
                        {isOsm
                          ? item.address || 'Real OpenStreetMap location'
                          : `${item.eta_min ?? item.delivery_time_min}–${item.eta_max ?? item.delivery_time_max} min · ${formatCurrency(item.dynamic_delivery_fee ?? item.delivery_fee)} fee`}
                      </Text>
                      <Text
                        style={[
                          styles.openBadge,
                          { color: isOsm ? '#0284c7' : item.is_deliverable_here === false ? COLORS.danger : COLORS.success },
                        ]}
                      >
                        {isOsm ? 'Open Map' : item.is_deliverable_here === false ? 'Outside Zone' : 'Delivers Here'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {inlineMenu.length > 0 && (
                  <View style={styles.menuDrawer}>
                    <TouchableOpacity
                      onPress={() => setExpandedMenuId(isExpanded ? null : item.id)}
                      style={styles.rowBetween}
                    >
                      <Text style={styles.menuToggleText}>
                        {isExpanded ? 'Hide Complete Menu' : `View Complete Menu (${inlineMenu.length} dishes)`}
                      </Text>
                      <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.brand} />
                    </TouchableOpacity>

                    {isExpanded && (
                      <View style={{ marginTop: 8, gap: 6 }}>
                        {inlineMenu.map((fi: any) => (
                          <View key={fi.id} style={styles.menuRow}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.menuItemName} numberOfLines={1}>{fi.name}</Text>
                              <Text style={styles.menuItemMeta}>{fi.menu_section || 'Menu'} · {formatCurrency(fi.price)}</Text>
                            </View>
                            <TouchableOpacity onPress={() => addToCart(fi.id, 1, item.branch?.id)} style={styles.quickAdd}>
                              <Ionicons name="add" size={16} color={COLORS.white} />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { backgroundColor: COLORS.dark, paddingTop: 48, paddingHorizontal: 16, paddingBottom: 14 },
  brand: { fontSize: 21, fontWeight: '900', color: COLORS.white, letterSpacing: -0.5 },
  gpsBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.brand, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  gpsBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  locText: { fontSize: 12, color: '#D1D5DB', marginTop: 4, fontWeight: '600' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, marginTop: 10, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.dark },
  radChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  radChipActive: { backgroundColor: COLORS.dark, borderColor: COLORS.dark },
  radText: { fontSize: 11, fontWeight: '800', color: COLORS.text },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  card: { backgroundColor: COLORS.white, borderRadius: 16, overflow: 'hidden', elevation: 2 },
  cardImage: { width: '100%', height: 155, backgroundColor: '#E5E7EB' },
  cardBody: { padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark, flex: 1, marginRight: 8 },
  distBadge: { backgroundColor: COLORS.dark, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  distText: { color: COLORS.white, fontSize: 11, fontWeight: '800' },
  cuisine: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  branchText: { fontSize: 11, color: COLORS.brandDark, fontWeight: '700', marginTop: 2 },
  meta: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  openBadge: { fontSize: 11, fontWeight: '800' },
  menuDrawer: { borderTopWidth: 1, borderColor: COLORS.border, backgroundColor: '#F9FAFB', paddingHorizontal: 14, paddingVertical: 10 },
  menuToggleText: { fontSize: 12, fontWeight: '800', color: COLORS.brand },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.white, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: COLORS.border },
  menuItemName: { fontSize: 13, fontWeight: '700', color: COLORS.dark },
  menuItemMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  quickAdd: { width: 28, height: 28, borderRadius: 8, backgroundColor: COLORS.brand, justifyContent: 'center', alignItems: 'center' },
});
