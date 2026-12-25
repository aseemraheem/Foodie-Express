'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, logout } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role !== 'admin') {
        logout();
        setError('Access denied: this account does not have administrator privileges.');
        return;
      }
      showToast('Signed in to Admin Control Center.', 'success');
      router.push('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid administrator credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md items-center px-4 py-12">
      <div className="w-full overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-card">
        <div className="bg-ink-950 px-8 py-7 text-white">
          <BrandLogo dark />
          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-500/20 px-3 py-1 text-xs font-bold text-brand-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Protected Owner Portal
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Admin Sign In</h1>
          <p className="mt-1 text-xs text-gray-400">
            Role-based access enforced server-side. Only authorized admin accounts may proceed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-8">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-ink-600">
              Admin Email
            </label>
            <div className="relative mt-1.5">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
                className="input-field !pl-10"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-ink-600">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="input-field !pl-10 !pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-ink-900"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full !py-3">
            {submitting ? 'Verifying...' : 'Sign in to Control Center'}
            <ArrowRight className="h-4 w-4" />
          </button>

          <Link
            href="/"
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 pt-2 text-xs font-bold text-ink-500 hover:text-brand-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Customer Storefront
          </Link>
        </form>
      </div>
    </div>
  );
}
