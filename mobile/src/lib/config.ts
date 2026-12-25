import Constants from 'expo-constants';

// Connected directly to the live deployed Foodie Express backend on Vercel + Neon PostgreSQL
export const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  'https://foodie-express-api.vercel.app/api';

export const APP_AUTHOR = {
  name: 'Aseem Raheem',
  email: 'aseemraheem10@gmail.com',
  github: 'https://github.com/aseemraheem/Foodie-Express',
  liveWeb: 'https://foodie-express-sage.vercel.app',
  version: '2.0.0',
};

export const COLORS = {
  brand: '#E21B70',
  brandDark: '#C2185B',
  brandSoft: '#FFF0F6',
  dark: '#0B0F17',
  text: '#1F2937',
  muted: '#6B7280',
  border: '#E5E7EB',
  bg: '#F8F9FB',
  white: '#FFFFFF',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
};

export function formatCurrency(val: number | string | undefined): string {
  return `Rs. ${Math.round(Number(val || 0)).toLocaleString()}`;
}

export function formatDistance(km: number | null | undefined): string {
  if (km == null || !Number.isFinite(Number(km))) return '—';
  const v = Number(km);
  if (v < 1) return `${Math.round(v * 1000)} m`;
  return `${v.toFixed(1)} km`;
}
