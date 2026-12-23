import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Android emulator maps host localhost to 10.0.2.2; web/iOS use localhost.
// Override with EXPO_PUBLIC_API_URL for deployed backend or LAN IP on physical devices.
const defaultHost = Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api';

export const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  defaultHost;

export const COLORS = {
  brand: '#E21B70',
  brandDark: '#C2185B',
  brandSoft: '#FFF0F6',
  dark: '#111827',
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
