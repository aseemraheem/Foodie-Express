# FOODIE EXPRESS — Installation, Deployment & Mobile APK Guide

## 1. Local Setup (Quick Start)

### Prerequisites
- Node.js 18+ (tested on Node v26.14.0)
- npm 9+
- Neon PostgreSQL database (already provisioned for this workspace)

### Backend Setup (`backend/`)
```powershell
cd backend
npm install
# Copy .env.example to .env and set DATABASE_URL, DATABASE_URL_UNPOOLED, JWT_SECRET, ADMIN_SEED_PASSWORD
npm run migrate
npm run seed
npm run dev
```
Backend runs at `http://localhost:5000` (health check: `GET /api/health`).

### Web Frontend Setup (`web/`)
```powershell
cd web
npm install
# Ensure .env.local contains: NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm run dev
```
Web application runs at `http://localhost:3000`.

### Automated API Tests
```powershell
cd backend
npm test
```

---

## 2. Admin & Demo Accounts

> **Security Note:** Never hardcode admin credentials in frontend code. The backend seeds the admin account using `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` from `backend/.env`.

- **Admin Dashboard:** `/admin`
  - Seed Email: `admin@foodieexpress.app` (password configured in `backend/.env` as `ADMIN_SEED_PASSWORD`)
- **Demo Customer Account:**
  - Email: `ayesha@demo.foodieexpress.app`
  - Password: `Customer@123!`

---

## 3. Deploying Backend (Render / Railway — Free Tier)

1. Push `foodie-express/` to a GitHub repository.
2. Create a new **Web Service** on [Render](https://render.com) or [Railway](https://railway.app) pointing to the `backend/` root directory.
3. Configure Build & Start commands:
   - **Build:** `npm install`
   - **Start:** `npm start`
4. Add Environment Variables:
   - `NODE_ENV=production`
   - `DATABASE_URL` (Neon pooled URI with `?sslmode=require`)
   - `DATABASE_URL_UNPOOLED` (Neon direct URI)
   - `JWT_SECRET` (random 64-character secret)
   - `CORS_ORIGINS=https://your-vercel-app.vercel.app`
   - `ADMIN_SEED_EMAIL` & `ADMIN_SEED_PASSWORD`
5. Once live, verify `https://your-backend-url/api/health`.

---

## 4. Deploying Web Frontend (Vercel — Free Tier)

1. Import the GitHub repository into [Vercel](https://vercel.com).
2. Set **Root Directory** to `web`.
3. Add Environment Variable:
   - `NEXT_PUBLIC_API_URL=https://your-backend-url/api`
4. Deploy and verify the live HTTPS URL!

---

## 5. Mobile App Setup & Android APK Build (Expo)

```powershell
cd mobile
npm install
# For Android Emulator (backend on host port 5000):
npx expo start --android
# For physical phone on same Wi-Fi, set your computer's LAN IP:
$env:EXPO_PUBLIC_API_URL="http://192.168.1.X:5000/api"
npx expo start
```

### Building an Installable Android APK with EAS
`mobile/eas.json` is already pre-configured with a `preview` profile that produces a standalone `.apk`.

```powershell
npm install -g eas-cli
eas login
cd mobile
eas build -p android --profile preview
```
When the build finishes, Expo provides a direct download link and QR code to install `Foodie Express` on any Android device!
