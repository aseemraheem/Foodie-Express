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
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

const VOUCHERS = [
  { code: 'FOODIE10', title: '10% OFF', sub: 'All partner orders', bg: '#E21B70' },
  { code: 'WELCOME200', title: 'Rs. 200 OFF', sub: 'First order special', bg: '#111827' },
  { code: 'EXPRESS50', title: 'Rs. 50 OFF', sub: 'Fast saver', bg: '#6D28D9' },
];

const MOODS = [
  { label: 'Desi Night', slug: 'pakistani' },
  { label: 'Quick Bite', slug: 'burgers' },
  { label: 'Smoky BBQ', slug: 'bbq-grill' },
  { label: 'Sweet Tooth', slug: 'desserts' },
  { label: 'Cafe & Chai', slug: 'cafe' },
];

export function HomeScreen({ navigation }: any) {
  const { addToCart } = useCart();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 700;
  const imgHeight = Math.round(Math.min(Math.max(width * 0.42, 145), 210));

  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [quickFilter, setQuickFilter] = useState<'all' | 'partners' | 'top' | 'near'>('all');
  const [radiusKm, setRadiusKm] = useState<number | null>(5);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('All Pakistan · Tap to detect GPS');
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
          'Allow GPS access to automatically discover nearest restaurants anywhere in Pakistan.'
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
          : rev.supported_city_match || rev.city || 'Detected Location';
        setLocationLabel(label);
      } catch {
        setLocationLabel(`${lat.toFixed(3)}, ${lng.toFixed(3)}`);
      }
    } catch {
      Alert.alert('GPS Error', 'Could not detect GPS position. Showing all available kitchens.');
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
        // leave current list intact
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

  const visibleRestaurants = restaurants.filter((item) => {
    if (quickFilter === 'partners' && item.source === 'osm_live') return false;
    if (quickFilter === 'top' && !(Number(item.rating) >= 4 || item.is_featured)) return false;
    if (quickFilter === 'near' && item.distance_km != null && item.distance_km > 3) return false;
    return true;
  });

  const resolveImage = (url: string) =>
    url?.startsWith('http')
      ? url
      : 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80';

  const renderHeader = () => (
    <View>
      {/* Quick Service Tiles (Unique Foodie Express Layout) */}
      <View style={styles.tilesGrid}>
        {[
          { key: 'all', title: 'Food Delivery', sub: 'All nearby', icon: 'bicycle', color: COLORS.brand, bg: '#FFF1F6' },
          { key: 'near', title: 'Near Me ≤3km', sub: 'Fast radius', icon: 'flash', color: '#059669', bg: '#ECFDF5' },
          { key: 'partners', title: 'Order Online', sub: 'Full menus', icon: 'shield-checkmark', color: '#0284C7', bg: '#F0F9FF' },
          { key: 'top', title: 'Top Picks', sub: 'Featured', icon: 'star', color: '#D97706', bg: '#FFFBEB' },
        ].map((t) => {
          const active = quickFilter === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => {
                setQuickFilter(t.key as any);
                if (t.key === 'near' && coords) setRadiusKm(3);
              }}
              style={[styles.tile, active && styles.tileActive]}
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.tileTitle} numberOfLines={1}>{t.title}</Text>
                <Text style={styles.tileSub} numberOfLines={1}>{t.sub}</Text>
              </View>
              <View style={[styles.tileIcon, { backgroundColor: t.bg }]}>
                <Ionicons name={t.icon as any} size={18} color={t.color} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Vouchers Carousel */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hPad}>
        {VOUCHERS.map((v) => (
          <View key={v.code} style={[styles.voucherCard, { backgroundColor: v.bg }]}>
            <Text style={styles.voucherTitle}>{v.title}</Text>
            <Text style={styles.voucherSub}>{v.sub}</Text>
            <View style={styles.voucherCodePill}>
              <Text style={styles.voucherCodeText}>{v.code}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Cuisines Strip */}
      <Text style={styles.sectionTitle}>Cuisines</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hPad}>
        <TouchableOpacity
          onPress={() => setSelectedCat('all')}
          style={[styles.chip, selectedCat === 'all' && styles.chipActive]}
        >
          <Text style={[styles.chipText, selectedCat === 'all' && { color: COLORS.white }]}>All</Text>
        </TouchableOpacity>
        {categories.map((c) => (
          <TouchableOpacity
            key={c.id}
            onPress={() => setSelectedCat(selectedCat === c.slug ? 'all' : c.slug)}
            style={[styles.chip, selectedCat === c.slug && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCat === c.slug && { color: COLORS.white }]}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Food Moods */}
      <Text style={[styles.sectionTitle, { marginTop: 12 }]}>Quick Food Moods</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hPad}>
        {MOODS.map((m) => (
          <TouchableOpacity
            key={m.slug}
            onPress={() => setSelectedCat(selectedCat === m.slug ? 'all' : m.slug)}
            style={[styles.moodPill, selectedCat === m.slug && styles.moodPillActive]}
          >
            <Text style={[styles.moodText, selectedCat === m.slug && { color: COLORS.white }]}>{m.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Smart Distance Radius Bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.hPad, { marginTop: 10 }]}>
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

      <View style={[styles.rowBetween, { paddingHorizontal: 16, marginTop: 14, marginBottom: 4 }]}>
        <Text style={styles.feedHeading}>
          Restaurants ({visibleRestaurants.length})
        </Text>
        {(selectedCat !== 'all' || quickFilter !== 'all') && (
          <TouchableOpacity onPress={() => { setSelectedCat('all'); setQuickFilter('all'); }}>
            <Text style={{ color: COLORS.brand, fontWeight: '800', fontSize: 12 }}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* CLEAN FOODPANDA-STYLE PINK SAFE-AREA HEADER (ZERO OVERLAP, NO MAP!) */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <View style={styles.rowBetween}>
          <TouchableOpacity onPress={detectGps} style={styles.locWrap} activeOpacity={0.8}>
            <View style={styles.locIconCircle}>
              <Ionicons name="location" size={16} color={COLORS.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.deliverToLabel}>DELIVERING TO</Text>
              <Text style={styles.locText} numberOfLines={1}>{locationLabel}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={detectGps} style={styles.gpsBtn} disabled={detecting}>
            <Ionicons name="locate" size={14} color={COLORS.brand} />
            <Text style={styles.gpsBtnText}>{detecting ? '...' : 'GPS'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={17} color={COLORS.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => load(search)}
            placeholder="Search restaurants or dishes..."
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {search ? (
            <TouchableOpacity onPress={() => { setSearch(''); load(''); }}>
              <Ionicons name="close-circle" size={18} color={COLORS.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.brand} />
          <Text style={{ marginTop: 8, color: COLORS.muted, fontSize: 12, fontWeight: '600' }}>
            Finding nearby restaurants...
          </Text>
        </View>
      ) : (
        <FlatList
          key={isTablet ? 'grid-2' : 'list-1'}
          numColumns={isTablet ? 2 : 1}
          columnWrapperStyle={isTablet ? { gap: 12, paddingHorizontal: 16 } : undefined}
          data={visibleRestaurants}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(); }}
              tintColor={COLORS.brand}
            />
          }
          contentContainerStyle={{ paddingBottom: 28, gap: 12 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 28, paddingHorizontal: 24 }}>
              <Text style={{ textAlign: 'center', fontWeight: '800', fontSize: 15, color: COLORS.dark }}>
                No restaurants within {radiusKm || 'selected'} km
              </Text>
              {closestKm != null && (
                <Text style={{ textAlign: 'center', color: COLORS.muted, marginTop: 6, fontSize: 12 }}>
                  Nearest branch is {closestKm.toFixed(1)} km away.
                </Text>
              )}
              <TouchableOpacity
                onPress={() => { setRadiusKm(null); setQuickFilter('all'); setSelectedCat('all'); }}
                style={styles.emptyBtn}
              >
                <Text style={{ color: COLORS.white, fontWeight: '800', fontSize: 12 }}>Show All Nearest</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const isExpanded = expandedMenuId === item.id;
            const isOsm = item.source === 'osm_live';
            const inlineMenu = item.menu || [];
            const lat = item.branch?.latitude;
            const lng = item.branch?.longitude;
            const openDirections = () => {
              const target =
                item.source_url ||
                (lat != null && lng != null
                  ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
                  : null);
              if (target) {
                Linking.openURL(target).catch(() =>
                  Alert.alert(item.name, item.address || 'Real location via OpenStreetMap.')
                );
              }
            };

            return (
              <View style={[styles.card, isTablet ? { flex: 1 } : { marginHorizontal: 16 }]}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() =>
                    isOsm
                      ? openDirections()
                      : navigation.navigate('RestaurantDetail', { id: item.slug || item.id, name: item.name, branchId: item.branch?.id })
                  }
                >
                  <View>
                    <Image source={{ uri: resolveImage(item.image_url) }} style={[styles.cardImage, { height: imgHeight }]} />
                    <View style={[styles.sourceTag, { backgroundColor: isOsm ? '#0284C7' : COLORS.brand }]}>
                      <Text style={styles.sourceTagText}>{isOsm ? 'OSM Live' : 'Order Online'}</Text>
                    </View>
                    {!isOsm && (
                      <View style={styles.etaBadge}>
                        <Text style={styles.etaText}>
                          {item.eta_min ?? item.delivery_time_min}–{item.eta_max ?? item.delivery_time_max} min
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                      {item.distance_km != null && (
                        <View style={styles.distBadge}>
                          <Text style={styles.distText}>{formatDistance(item.distance_km)}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.cuisine} numberOfLines={1}>{item.cuisine_type}</Text>
                    {item.branch?.branch_name ? (
                      <Text style={styles.branchText} numberOfLines={1}>
                        {item.branch.branch_name} · {item.branch.city}
                      </Text>
                    ) : null}

                    <View style={[styles.rowBetween, { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: '#F3F4F6' }]}>
                      <Text style={styles.meta} numberOfLines={1}>
                        {isOsm
                          ? item.address || 'Directions available'
                          : `${formatCurrency(item.dynamic_delivery_fee ?? item.delivery_fee)} delivery`}
                      </Text>
                      <Text style={[styles.statusText, { color: isOsm ? '#0284C7' : item.is_deliverable_here === false ? COLORS.danger : COLORS.success }]}>
                        {isOsm ? 'View Place' : item.is_deliverable_here === false ? 'Outside Zone' : 'Delivers'}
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
                        {isExpanded ? 'Hide Menu' : `Quick Menu (${inlineMenu.length} dishes)`}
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
  container: { flex: 1, backgroundColor: '#F7F7F9' },
  header: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  locWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, marginRight: 8 },
  locIconCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  deliverToLabel: { fontSize: 9, fontWeight: '800', color: '#FFE4EE', letterSpacing: 0.6 },
  locText: { fontSize: 13, color: COLORS.white, fontWeight: '800' },
  gpsBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.white, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 18 },
  gpsBtnText: { color: COLORS.brand, fontSize: 11, fontWeight: '800' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    borderRadius: 24, paddingHorizontal: 14, paddingVertical: 10, marginTop: 12, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.dark, paddingVertical: 0 },
  tilesGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, paddingTop: 12, gap: 8 },
  tile: {
    width: '48.7%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.white, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#ECEEF2',
  },
  tileActive: { borderColor: COLORS.brand, backgroundColor: '#FFF9FB' },
  tileTitle: { fontSize: 13, fontWeight: '800', color: COLORS.dark },
  tileSub: { fontSize: 10, color: COLORS.muted, marginTop: 1 },
  tileIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },
  hPad: { paddingHorizontal: 14, gap: 8, paddingVertical: 6 },
  voucherCard: { width: 175, borderRadius: 16, padding: 13, marginRight: 2 },
  voucherTitle: { fontSize: 16, fontWeight: '900', color: COLORS.white },
  voucherSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  voucherCodePill: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  voucherCodeText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.dark, paddingHorizontal: 16, marginTop: 10 },
  feedHeading: { fontSize: 16, fontWeight: '900', color: COLORS.dark },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  moodPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#FFF1F6', borderWidth: 1, borderColor: '#FECDD3' },
  moodPillActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  moodText: { fontSize: 11, fontWeight: '800', color: '#9D174D' },
  radChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  radChipActive: { backgroundColor: COLORS.dark, borderColor: COLORS.dark },
  radText: { fontSize: 11, fontWeight: '800', color: COLORS.text },
  card: { backgroundColor: COLORS.white, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: '#ECEEF2' },
  cardImage: { width: '100%', backgroundColor: '#E5E7EB' },
  sourceTag: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12 },
  sourceTagText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  etaBadge: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  etaText: { fontSize: 11, fontWeight: '800', color: COLORS.dark },
  cardBody: { padding: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.dark, flex: 1, marginRight: 8 },
  distBadge: { backgroundColor: COLORS.dark, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  distText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  cuisine: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  branchText: { fontSize: 11, color: COLORS.brandDark, fontWeight: '700', marginTop: 2 },
  meta: { fontSize: 11, fontWeight: '600', color: COLORS.text, flex: 1, marginRight: 8 },
  statusText: { fontSize: 11, fontWeight: '800' },
  menuDrawer: { borderTopWidth: 1, borderColor: COLORS.border, backgroundColor: '#F9FAFB', paddingHorizontal: 13, paddingVertical: 10 },
  menuToggleText: { fontSize: 12, fontWeight: '800', color: COLORS.brand },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.white, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: COLORS.border },
  menuItemName: { fontSize: 13, fontWeight: '700', color: COLORS.dark },
  menuItemMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  quickAdd: { width: 28, height: 28, borderRadius: 8, backgroundColor: COLORS.brand, justifyContent: 'center', alignItems: 'center' },
  emptyBtn: { marginTop: 14, backgroundColor: COLORS.brand, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
});
