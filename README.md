# FOODIE EXPRESS — Full-Stack Food Ordering Platform

A commercial-quality, Foodpanda-inspired full-stack food delivery platform built with:

- **Web Frontend (`web/`):** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Mobile App (`mobile/`):** React Native + Expo (Android-compatible, EAS APK ready)
- **Backend API (`backend/`):** Node.js, Express, Zod validation, salted `scrypt` + JWT auth, Server-Sent Events (SSE) for real-time order updates
- **Database:** Lakebase PostgreSQL 18 hosted on **Neon** (10 normalized tables with ACID checkout transactions)

## Key Features
- Complete customer journey: Browse, Search, Filter, Restaurant Menus, Item Modal, Persistent Cart, Promo Codes, Free Delivery Threshold, Address Book, Checkout (COD + Demo Online Pay), Live Order Tracking (SSE), Order History, Profile Management
- Protected Role-Based Admin Dashboard: Sales KPIs, 7-Day Revenue Chart, Live Order Stream, Order Status Updates, CRUD for Restaurants, Menu Items, Categories & User Management
- Responsive desktop, tablet & mobile layouts with bottom navigation bar
- 12/12 passing automated backend integration tests against live Neon PostgreSQL
- Full Software Engineering documentation in [`docs/`](./docs/)

## Quick Links
- [SRS & System Design (UML / DFD / ER / Class / Sequence / Activity)](./docs/SRS_AND_DESIGN.md)
- [Testing Report](./docs/TESTING_REPORT.md)
- [Installation, Deployment & APK Build Guide](./docs/INSTALLATION_AND_DEPLOYMENT.md)
- [User Manual](./docs/USER_MANUAL.md)
