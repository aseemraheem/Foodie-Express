'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { User, MapPin, Plus, Trash2, CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { Address, User as UserType } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, setUser, logout } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    street_address: '',
    apartment: '',
    city: 'Lahore',
    postal_code: '',
    delivery_instructions: '',
    is_default: false,
  });

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name || '');
    setPhone(user.phone || '');
    apiRequest<{ addresses: Address[] }>('/addresses')
      .then((d) => setAddresses(d.addresses))
      .catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ user: UserType }>('/auth/me', {
        method: 'PUT',
        body: JSON.stringify({ full_name: fullName, phone }),
      });
      setUser(res.user);
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ address: Address }>('/addresses', {
        method: 'POST',
        body: JSON.stringify(addrForm),
      });
      const list = await apiRequest<{ addresses: Address[] }>('/addresses');
      setAddresses(list.addresses);
      setShowAddrForm(false);
      setAddrForm({ label: 'Home', street_address: '', apartment: '', city: 'Lahore', postal_code: '', delivery_instructions: '', is_default: false });
      showToast(`${res.address.label} address added!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address.', 'error');
    }
  };

  const handleSetDefault = async (id: string) => {
    await apiRequest(`/addresses/${id}/default`, { method: 'PATCH' });
    const list = await apiRequest<{ addresses: Address[] }>('/addresses');
    setAddresses(list.addresses);
    showToast('Default address updated.', 'success');
  };

  const handleDeleteAddress = async (id: string) => {
    await apiRequest(`/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address removed.', 'info');
  };

  if (loading) return <div className="py-20 text-center text-sm text-ink-500">Loading profile...</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-ink-900">Sign in to manage your profile</h1>
        <Link href="/login" className="btn-primary mt-5">Log in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">My Profile</h1>
          <p className="mt-1 text-sm text-ink-500">Manage your personal details and saved delivery addresses.</p>
        </div>
        <div className="flex gap-2">
          {user.role === 'admin' && (
            <Link href="/admin" className="btn-dark">
              <ShieldCheck className="h-4 w-4 text-brand-400" /> Admin Panel
            </Link>
          )}
          <button
            onClick={() => { logout(); router.push('/'); }}
            className="btn-secondary !border-rose-200 !text-rose-600 hover:!bg-rose-50"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Account Form */}
        <form onSubmit={handleSaveProfile} className="card p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-pink">
              <User className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-extrabold text-ink-900">{user.full_name}</p>
              <span className="inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-600">
                {user.role}
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-ink-500">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="input-field mt-1" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-ink-500">Email</label>
              <input value={user.email} disabled className="input-field mt-1 bg-gray-100 text-gray-500" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-ink-500">Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field mt-1" />
            </div>
            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Address Book */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink-900">
              <MapPin className="h-5 w-5 text-brand-500" /> Saved Addresses
            </h2>
            <button onClick={() => setShowAddrForm((v) => !v)} className="btn-primary !px-3.5 !py-2 text-xs">
              <Plus className="h-4 w-4" /> Add Address
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={handleAddAddress} className="mt-4 grid gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2">
              <input required placeholder="Label (Home, Office)" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="input-field" />
              <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="input-field" />
              <input required placeholder="Street address" value={addrForm.street_address} onChange={(e) => setAddrForm({ ...addrForm, street_address: e.target.value })} className="input-field sm:col-span-2" />
              <input placeholder="Apartment / Floor" value={addrForm.apartment} onChange={(e) => setAddrForm({ ...addrForm, apartment: e.target.value })} className="input-field" />
              <input placeholder="Postal code" value={addrForm.postal_code} onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })} className="input-field" />
              <input placeholder="Delivery instructions" value={addrForm.delivery_instructions} onChange={(e) => setAddrForm({ ...addrForm, delivery_instructions: e.target.value })} className="input-field sm:col-span-2" />
              <label className="flex items-center gap-2 text-xs font-semibold text-ink-700 sm:col-span-2">
                <input type="checkbox" checked={addrForm.is_default} onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })} className="rounded text-brand-500" />
                Set as default delivery address
              </label>
              <div className="flex gap-2 sm:col-span-2">
                <button type="submit" className="btn-primary !py-2">Save</button>
                <button type="button" onClick={() => setShowAddrForm(false)} className="btn-secondary !py-2">Cancel</button>
              </div>
            </form>
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {addresses.length === 0 ? (
              <p className="col-span-2 py-8 text-center text-sm text-ink-500">No addresses saved yet.</p>
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="rounded-2xl border border-gray-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-600">
                      {addr.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {addr.is_default ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Default
                        </span>
                      ) : (
                        <button onClick={() => handleSetDefault(addr.id)} className="text-[11px] font-bold text-ink-500 hover:text-brand-600">
                          Make Default
                        </button>
                      )}
                      <button onClick={() => handleDeleteAddress(addr.id)} className="text-gray-400 hover:text-rose-500">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-sm font-bold text-ink-900">{addr.street_address}</p>
                  <p className="text-xs text-ink-500">{[addr.apartment, addr.city, addr.postal_code].filter(Boolean).join(', ')}</p>
                  {addr.delivery_instructions && (
                    <p className="mt-1 text-xs text-ink-400">Note: {addr.delivery_instructions}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
