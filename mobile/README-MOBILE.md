# FOODIE EXPRESS — Mobile App (React Native / Expo Android)

**Designed & Developed by:** Aseem Raheem (`aseemraheem10@gmail.com`)  
**Package ID:** `com.aseemraheem.foodieexpress`  
**Version:** 2.0.0  
**Live Website:** https://foodie-express-sage.vercel.app/  
**Live Backend API:** https://foodie-express-api.vercel.app/api

## Features Included
- Real GPS location detection (`expo-location`) across **all of Pakistan**
- Radius filters (`≤ 3 km`, `≤ 5 km`, `≤ 10 km`, `≤ 20 km`, `All`)
- Nearby partner kitchens + live OpenStreetMap discovery for any Pakistani city/town
- Complete inline expandable menus & restaurant details
- Cart, checkout (Cash on Delivery), and order tracking
- Profile & Developer credits (**Aseem Raheem**)

## Option 1 — Run Locally on Your Phone (Expo Go)
1. Install **Node.js 20+** on your PC and **Expo Go** on your Android/iOS phone.
2. Open a terminal inside this folder and run:
   ```bash
   npm install
   npx expo start
   ```
3. Scan the QR code with Expo Go on your phone.

## Option 2 — Build Installable Android APK (Expo EAS Cloud)
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
EAS builds an installable `.apk` and gives you a direct download link.

## Option 3 — Install Immediately on Android / iPhone (PWA)
Visit **https://foodie-express-sage.vercel.app/download** from your mobile browser and tap **Install App** (or Chrome menu → *Add to Home screen*).
