'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Smartphone,
  Download,
  FileArchive,
  CheckCircle2,
  MapPin,
  ShoppingBag,
  Bell,
  ShieldCheck,
  Code2,
  ArrowLeft,
  ExternalLink,
  Share,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const APK_RELEASE_URL =
  'https://github.com/aseemraheem/Foodie-Express/releases/download/android-latest/FoodieExpress.apk';
const RELEASES_PAGE_URL = 'https://github.com/aseemraheem/Foodie-Express/releases';
const SOURCE_ZIP_PATH = '/downloads/Foodie-Express-Mobile-App.zip';

export default function DownloadPage() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', () => setInstalled(true));
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const handlePwaInstall = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setDeferred(null);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Storefront
      </Link>

      {/* Hero */}
      <div className="mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-ink-950 via-ink-900 to-brand-900 p-8 text-white shadow-card sm:p-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo dark />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-brand-200">
            <Code2 className="h-3.5 w-3.5" /> Developed by Aseem Raheem
          </span>
        </div>

        <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Download <span className="text-brand-400">Foodie Express</span> Mobile App
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-300 sm:text-base">
          Use Foodie Express directly on your Android or iPhone — live GPS restaurant discovery across{' '}
          <strong className="text-white">all of Pakistan</strong>, interactive map, complete menus, cart,
          Cash on Delivery checkout, and real-time order tracking.
        </p>

        {/* Primary Download Actions */}
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {/* Option 1: Direct APK */}
          <a
            href={APK_RELEASE_URL}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col justify-between rounded-2xl border border-brand-400/50 bg-brand-500 p-5 text-white shadow-pink transition hover:bg-brand-600"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-100">
                <Smartphone className="h-4 w-4" /> Android APK
              </div>
              <p className="mt-2 text-lg font-extrabold">Download APK</p>
              <p className="mt-1 text-xs text-brand-100">
                Built via GitHub Actions Cloud from the Expo React Native project.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold">
              <Download className="h-4 w-4" /> FoodieExpress.apk
            </span>
          </a>

          {/* Option 2: Separate ZIP File hosted directly on Website */}
          <a
            href={SOURCE_ZIP_PATH}
            download="Foodie-Express-Mobile-App.zip"
            className="flex flex-col justify-between rounded-2xl border border-white/20 bg-white/10 p-5 text-white backdrop-blur transition hover:bg-white/20"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                <FileArchive className="h-4 w-4" /> Separate File
              </div>
              <p className="mt-2 text-lg font-extrabold">Mobile App Package (.zip)</p>
              <p className="mt-1 text-xs text-gray-200">
                Complete React Native / Expo source project hosted directly on this website.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
              <Download className="h-4 w-4" /> Download .ZIP Directly
            </span>
          </a>

          {/* Option 3: Instant PWA Install */}
          <button
            type="button"
            onClick={handlePwaInstall}
            disabled={!deferred && !installed}
            className="flex flex-col justify-between rounded-2xl border border-white/20 bg-white p-5 text-left text-ink-900 shadow-lg transition hover:bg-brand-50 disabled:cursor-default disabled:opacity-95"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-600">
                <CheckCircle2 className="h-4 w-4" /> Instant Install
              </div>
              <p className="mt-2 text-lg font-extrabold">
                {installed ? 'App Installed!' : 'Install Web App (PWA)'}
              </p>
              <p className="mt-1 text-xs text-ink-600">
                {deferred
                  ? 'Tap here to add Foodie Express to your phone home screen immediately.'
                  : 'Open in Chrome (Android) or Safari (iPhone) and tap "Install / Add to Home Screen".'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-brand-600">
              {installed ? (
                <>Already on your device</>
              ) : deferred ? (
                <>
                  <Download className="h-4 w-4" /> Install Now (1-Tap)
                </>
              ) : (
                <>
                  <Share className="h-4 w-4" /> Use Browser Menu → Install
                </>
              )}
            </span>
          </button>
        </div>

        <p className="mt-4 text-xs text-gray-300">
          APK build note: If the direct APK download is still compiling on GitHub Actions, check the{' '}
          <a
            href={RELEASES_PAGE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-brand-300 underline hover:text-white"
          >
            GitHub Releases page <ExternalLink className="h-3 w-3" />
          </a>{' '}
          or install the PWA above immediately on any phone.
        </p>
      </div>

      {/* How to Install Guides */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-lg font-extrabold text-ink-900">
            Option A: Install Android APK
          </h2>
          <ol className="mt-4 space-y-2.5 text-sm text-ink-600 list-decimal list-inside">
            <li>Tap <strong>Download APK</strong> above to save <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">FoodieExpress.apk</code>.</li>
            <li>Open your phone&apos;s Downloads folder and tap the APK file.</li>
            <li>If Android asks, enable <strong>&quot;Install unknown apps&quot;</strong> for your browser.</li>
            <li>Open <strong>Foodie Express</strong> and allow <strong>Location (GPS)</strong> permission.</li>
          </ol>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-extrabold text-ink-900">
            Option B: Install Instant App (Android &amp; iPhone)
          </h2>
          <ol className="mt-4 space-y-2.5 text-sm text-ink-600 list-decimal list-inside">
            <li>Open <strong>foodie-express-sage.vercel.app</strong> in Chrome (Android) or Safari (iPhone).</li>
            <li>On <strong>Android Chrome</strong>: tap the 3-dot menu → <strong>Add to Home screen / Install app</strong>.</li>
            <li>On <strong>iPhone Safari</strong>: tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.</li>
            <li>Launch from your home screen — runs full-screen with real GPS &amp; live updates.</li>
          </ol>
        </div>
      </div>

      {/* Features */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: MapPin, title: 'All Pakistan GPS', desc: 'Live nearby discovery in any city, town, or area via OSM + DB.' },
          { icon: ShoppingBag, title: 'Menus & Cart', desc: 'Browse partner menus, customize items, and place COD orders.' },
          { icon: Bell, title: 'Live Tracking', desc: 'Instant order status progression & in-app notifications.' },
          { icon: ShieldCheck, title: 'Built by Aseem Raheem', desc: 'Full-stack Next.js, Node/Express, Neon PG & Expo Android.' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="card p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-ink-900">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-500">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Developer Info Card */}
      <div className="card mt-8 p-6 text-center text-xs text-ink-500">
        <p className="font-bold text-ink-900">
          FOODIE EXPRESS Mobile App v2.0.0 — Designed &amp; Developed by Aseem Raheem
        </p>
        <p className="mt-1">
          Package ID: <code>com.aseemraheem.foodieexpress</code> · Email: aseemraheem10@gmail.com ·
          API: <code>https://foodie-express-api.vercel.app/api</code>
        </p>
      </div>
    </div>
  );
}
