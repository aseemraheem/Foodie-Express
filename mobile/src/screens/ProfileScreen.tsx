import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { APP_AUTHOR, COLORS } from '../lib/config';

export function ProfileScreen() {
  const { user, login, register, logout } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    setBusy(true);
    try {
      if (isRegister) {
        await register(fullName, email, phone, password);
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      Alert.alert('Authentication Failed', err?.message || 'Check your credentials.');
    } finally {
      setBusy(false);
    }
  };

  const DeveloperCreditsCard = () => (
    <View style={styles.creditCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name="code-slash" size={18} color={COLORS.brand} />
        <Text style={styles.creditTitle}>Developed by {APP_AUTHOR.name}</Text>
      </View>
      <Text style={styles.creditSub}>FOODIE EXPRESS v{APP_AUTHOR.version} · Full-Stack Mobile &amp; Web Platform</Text>
      <Text style={styles.creditBody}>
        Built by {APP_AUTHOR.name}: Real GPS nearby restaurant discovery (3 km / 5 km / 10 km / 20 km),
        interactive maps, complete categorized menus, customizations, atomic PostgreSQL checkout,
        live order status tracking, customer notifications, and protected owner/admin order management.
      </Text>
      <TouchableOpacity onPress={() => Linking.openURL(APP_AUTHOR.github)} style={styles.creditBtn}>
        <Text style={styles.creditBtnText}>View Project on GitHub</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 18, gap: 16 }}>
      {user ? (
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.full_name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user.full_name}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <Text style={styles.role}>{user.role.toUpperCase()}</Text>
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.heading}>{isRegister ? 'Create Account' : 'Welcome Back'}</Text>
          <Text style={styles.sub}>FOODIE EXPRESS Mobile</Text>

          {isRegister && (
            <>
              <TextInput placeholder="Full Name" value={fullName} onChangeText={setFullName} style={styles.input} />
              <TextInput placeholder="Phone Number" value={phone} onChangeText={setPhone} style={styles.input} keyboardType="phone-pad" />
            </>
          )}
          <TextInput
            placeholder="Email Address"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            secureTextEntry
          />

          <TouchableOpacity onPress={handleSubmit} disabled={busy} style={styles.primaryBtn}>
            <Text style={styles.primaryText}>{busy ? 'Please wait...' : isRegister ? 'Register' : 'Log In'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setIsRegister((v) => !v)} style={{ marginTop: 14 }}>
            <Text style={{ color: COLORS.brand, fontWeight: '700', textAlign: 'center' }}>
              {isRegister ? 'Already have an account? Log in' : "Don't have an account? Sign up"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <DeveloperCreditsCard />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: { backgroundColor: COLORS.white, borderRadius: 20, padding: 22, elevation: 2 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.brand, justifyContent: 'center', alignItems: 'center', alignSelf: 'center' },
  avatarText: { fontSize: 26, fontWeight: '900', color: COLORS.white },
  name: { fontSize: 20, fontWeight: '900', textAlign: 'center', marginTop: 12, color: COLORS.dark },
  email: { fontSize: 13, color: COLORS.muted, textAlign: 'center', marginTop: 2 },
  role: { fontSize: 11, fontWeight: '800', color: COLORS.brand, textAlign: 'center', marginTop: 6 },
  logoutBtn: { marginTop: 20, borderWidth: 1, borderColor: COLORS.danger, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  logoutText: { color: COLORS.danger, fontWeight: '800' },
  heading: { fontSize: 22, fontWeight: '900', color: COLORS.dark },
  sub: { fontSize: 12, color: COLORS.muted, marginBottom: 16 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 12, color: COLORS.dark },
  primaryBtn: { backgroundColor: COLORS.brand, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 4 },
  primaryText: { color: COLORS.white, fontWeight: '900', fontSize: 15 },
  creditCard: { backgroundColor: COLORS.dark, borderRadius: 20, padding: 20, elevation: 2 },
  creditTitle: { color: COLORS.white, fontSize: 16, fontWeight: '900' },
  creditSub: { color: '#F9A8D4', fontSize: 11, fontWeight: '700', marginTop: 4 },
  creditBody: { color: '#D1D5DB', fontSize: 12, lineHeight: 18, marginTop: 10 },
  creditBtn: { backgroundColor: COLORS.brand, borderRadius: 10, paddingVertical: 10, marginTop: 14, alignItems: 'center' },
  creditBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 12 },
});
