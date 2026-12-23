# FOODIE EXPRESS — Quality Assurance & Testing Report

**Date:** December 23, 2026  
**Environment:** Windows · Node.js v26.14.0 · Next.js 15.1.7 · Lakebase PostgreSQL 18 (Neon)  
**Test Types:** Automated Backend Integration Tests (`node --test` + `supertest`) + Live End-to-End Browser QA

---

## 1. Automated Backend API Integration Test Results (`12 / 12 PASS`)

Command: `cd backend && npm test`  
Suite duration: `23.28s` (live Neon PostgreSQL database)

| ID | Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| API-01 | `GET /api/health` | `200 OK`, `database: connected` | `200 OK`, connected | **PASS** |
| API-02 | `GET /api/categories` | `200 OK`, >= 8 seeded categories | `200 OK`, 10 categories | **PASS** |
| API-03 | `GET /api/restaurants` + `?search=burger` | Browse all + matching search filter | Returned 10 kitchens; search matched Burger kitchen | **PASS** |
| API-04 | `GET /api/restaurants/:id` | `200 OK`, menu items array | Returned full restaurant & menu | **PASS** |
| API-05 | `POST /api/auth/register` | `201 Created`, `role: customer`, JWT | Account created & signed token returned | **PASS** |
| API-06 | `POST /api/auth/register` (duplicate email) | `409 Conflict` | `409 Conflict` | **PASS** |
| API-07 | `POST /api/auth/login` (wrong password) | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| API-08 | `POST /api/auth/login` (valid customer) | `200 OK`, valid JWT | `200 OK`, JWT returned | **PASS** |
| API-09 | Admin RBAC (`GET /api/admin/stats`) | `401` unauth, `403` customer | `401` and `403` enforced | **PASS** |
| API-10 | Cart add + update quantity + total math | Accurate `subtotal = unit_price × qty` | Verified for qty 2 and qty 3 | **PASS** |
| API-11 | Address creation + atomic order checkout | `201 Created`, `Pending`, `COD`, cart cleared | Order created & cart emptied atomically | **PASS** |
| API-12 | Admin login, stats, status transitions, CRUD | `Pending → Confirmed → Delivered` (COD `Paid`), Create/Delete restaurant | All assertions passed | **PASS** |

---

## 2. Live Browser End-to-End Visual QA Results

Target: `http://localhost:3000` (API: `http://localhost:5000/api`)

| Area | Verification Checks | Result |
|---|---|---|
| Homepage (`/`) | Hero banner, 10 category chips, 10 restaurant cards, 8 trending dishes, 29/29 images loaded (`naturalWidth > 0`) | **PASS** |
| Restaurant Menus | Ratings, dietary badges (`Popular`, `Spicy`, `Vegetarian`), filter pills, sticky basket sidebar | **PASS** |
| Auth Flow | Customer login, logout, Admin login | **PASS** |
| Cart & Pricing | Item modal, special instructions, Add to Cart, Cart drawer & `/cart` totals (`Rs. 890 + Rs. 120 + Rs. 45 = Rs. 1,055`) | **PASS** |
| Live Order Tracking | `/orders` list + `/orders/[id]` 5-step stepper + `"Live Updates Active"` SSE badge | **PASS** |
| Admin Dashboard | KPI cards, `Live Order Stream Connected` badge, `Top Restaurants`, `Orders (3)` table with status `<select>` dropdowns | **PASS** |

### Bugs Found During Live QA & Fixed Immediately
1. **7-Day Sales Revenue Bar Chart Heights (`/admin`):** Inner bar wrapper used `flex-1` without an explicit pixel height, causing percentage-height bars to collapse to `0px`. **Fixed** by assigning an explicit `h-40` container height and verified on rebuild.
2. **Seeded Demo Order Subtotal Mismatch:** Sample orders in `seed.js` used hardcoded subtotals instead of summing the actual inserted `order_items`. **Fixed** in `seed.js` and recalculated live in Neon PostgreSQL so all `orders` and `payments` match item line totals exactly.
3. **Restaurant Sticky Basket Missing Service Fee Line:** Added the explicit `Service fee (5%)` row so `Subtotal + Delivery + Service fee = Total` is transparent on every screen.
4. **Cart Singular Pluralization:** Updated `"1 items"` to `"1 item"`.

---

## 3. Production Build Verification
- Next.js web app: `npm run build` completed with **0 errors**, **12 routes compiled cleanly**.
- Mobile Expo project (`mobile/`): Configured for Android (`com.foodieexpress.app`) with `eas.json` APK preview profile.
- Deployment Status: **Localhost verified**; public Vercel/Render deployment requires user account authentication / GitHub repo connection (see `INSTALLATION_AND_DEPLOYMENT.md`).
