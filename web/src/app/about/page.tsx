import React from 'react';
import Link from 'next/link';
import {
  Code2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Database,
  Bell,
  Layers,
  ExternalLink,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Real GPS & Distance-Based Discovery',
    desc: 'Browser & mobile geolocation detects latitude/longitude with OpenStreetMap reverse geocoding, filtering nearest verified restaurants within 3 km, 5 km, 10 km, or 20 km using Haversine coordinates.',
  },
  {
    icon: Layers,
    title: 'Interactive Map + Complete Inline Menus',
    desc: 'Synchronized Leaflet OpenStreetMap markers, branch details, opening hours, and full categorized restaurant menus with customizable sizes, spice levels, and add-ons.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Role-Based Owner Admin Console',
    desc: 'Dedicated /admin/login portal, server-verified JWT + salted scrypt authentication, order Approve / Reject with reason, status progression, immutable audit logs, and CSV bulk branch import.',
  },
  {
    icon: Bell,
    title: 'Real-Time Order Tracking & Notifications',
    desc: '7-stage order lifecycle (Pending → Confirmed → Preparing → Ready for Pickup → Out for Delivery → Delivered / Cancelled) with SSE live stream, polling fallback, and in-app customer notifications.',
  },
  {
    icon: Database,
    title: 'Normalized Neon PostgreSQL Architecture',
    desc: '14 relational tables including restaurants, multi-branch locations, delivery zones, menu customizations, orders, atomic transaction checkout, payments, reviews, notifications, and audit logs.',
  },
  {
    icon: Smartphone,
    title: 'Installable Mobile App (PWA + Expo Android)',
    desc: 'Full React Native / Expo Android codebase with native GPS location, plus installable Progressive Web App support directly from Android Chrome and iOS Safari.',
  },
];

const STACK = [
  'Next.js 15 (App Router)',
  'React 19 + TypeScript',
  'Tailwind CSS + Lucide',
  'React Native + Expo (Android)',
  'Node.js + Express REST API',
  'Lakebase PostgreSQL 18 (Neon)',
  'Leaflet + OpenStreetMap + Nominatim',
  'Server-Sent Events (SSE)',
  'Vercel Serverless Deployment',
  'GitHub CI/CD',
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-600 hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> Back to Storefront
      </Link>

      {/* Developer Hero Card */}
      <div className="mt-5 overflow-hidden rounded-3xl bg-ink-950 p-8 text-white shadow-card sm:p-12">
        <BrandLogo dark />
        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3.5 py-1 text-xs font-bold text-brand-300">
          <Code2 className="h-3.5 w-3.5" /> Project Credits &amp; Architecture
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Designed &amp; Built by <span className="text-brand-400">Aseem Raheem</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-300 sm:text-base">
          FOODIE EXPRESS is a full-stack, location-based food ordering and delivery management platform
          engineered independently by <strong className="text-white">Aseem Raheem</strong> — covering
          UI/UX design, GPS discovery, interactive mapping, backend REST API, PostgreSQL database design,
          owner/admin console, security hardening, mobile app development, testing, and live cloud deployment.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="https://github.com/aseemraheem/Foodie-Express"
            target="_blank"
            rel="noreferrer"
            className="btn-primary"
          >
            View Source on GitHub <ExternalLink className="h-4 w-4" />
          </a>
          <Link href="/restaurants" className="btn-secondary !border-white/20 !bg-white/10 !text-white hover:!bg-white/20">
            Explore Nearby Map
          </Link>
        </div>
      </div>

      {/* Contributions Grid */}
      <section className="mt-10">
        <h2 className="text-2xl font-extrabold tracking-tight text-ink-900">
          What Aseem Raheem Built in FOODIE EXPRESS
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-extrabold text-ink-900">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tech Stack */}
      <section className="card mt-10 p-6 sm:p-8">
        <h2 className="text-lg font-extrabold text-ink-900">Technology Stack</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {STACK.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> {s}
            </span>
          ))}
        </div>
        <p className="mt-6 border-t border-gray-100 pt-4 text-xs text-ink-500">
          Developer: <strong className="text-ink-900">Aseem Raheem</strong> · Email: aseemraheem10@gmail.com ·
          GitHub: github.com/aseemraheem/Foodie-Express
        </p>
      </section>
    </div>
  );
}
