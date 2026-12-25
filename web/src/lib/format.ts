import type { VerificationStatus } from './types';

export function formatCurrency(amount: number | string | undefined | null): string {
  const n = Number(amount || 0);
  return `Rs. ${Math.round(n).toLocaleString('en-PK')}`;
}

export function formatDistance(km: number | null | undefined): string {
  if (km == null || !Number.isFinite(Number(km))) return '—';
  const v = Number(km);
  if (v < 1) return `${Math.round(v * 1000)} m`;
  return `${v.toFixed(1)} km`;
}

export function formatDateTime(iso: string | undefined | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTime(iso: string | undefined | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export const ORDER_STATUS_FLOW = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
] as const;

export const ORDER_STATUS_STYLE: Record<string, { bg: string; text: string; dot: string }> = {
  Pending: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', dot: 'bg-amber-500' },
  Confirmed: { bg: 'bg-sky-50 border-sky-200', text: 'text-sky-700', dot: 'bg-sky-500' },
  Preparing: { bg: 'bg-violet-50 border-violet-200', text: 'text-violet-700', dot: 'bg-violet-500' },
  'Ready for Pickup': { bg: 'bg-indigo-50 border-indigo-200', text: 'text-indigo-700', dot: 'bg-indigo-500' },
  'Out for Delivery': { bg: 'bg-brand-50 border-brand-200', text: 'text-brand-600', dot: 'bg-brand-500' },
  Delivered: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  Cancelled: { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', dot: 'bg-rose-500' },
};

export const VERIFICATION_BADGE: Record<VerificationStatus, { label: string; className: string }> = {
  verified: { label: 'Verified Info', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  partial: { label: 'Partially Verified', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  unverified: { label: 'Needs Verification', className: 'bg-gray-100 text-gray-600 border-gray-200' },
  demo: { label: 'Demo Listing', className: 'bg-slate-100 text-slate-600 border-slate-200' },
};
