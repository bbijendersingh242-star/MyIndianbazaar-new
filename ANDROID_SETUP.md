# Indian Bazaar — Firebase & Android APK / AAB Setup Guide

## 1. Application Identity
- **App Name**: Indian Bazaar
- **Tagline**: India's Apna Buy & Sell Market
- **Package ID**: `com.indianbazaar.marketplace`

---

## 2. Firebase Free-Tier Configuration (Spark Plan)
The application uses Firebase free-tier services:
- **Cloud Firestore** (Free Spark Quota: 50K reads, 20K writes, 20K deletes/day) — Stores listings, user profiles, private chats, reports, categories, and notifications.
- **Firebase Authentication** (Free) — Email/Password, Google Sign-In, Password Reset, and optional Phone OTP.
- **Cloudinary Image CDN** (Free Tier) — Uploaded product photos and profile avatars are sent to the Express backend (`/api/upload-image`), verified via Firebase ID token, and permanently stored on Cloudinary with `quality: "auto"` and `fetch_format: "auto"`. Secure HTTPS Cloudinary URLs are persisted in Firestore so photos survive Render server restarts.

### Backend Environment Variables (Render / Server)
Configure these environment variables on your Node backend host (e.g. Render):
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

### Steps to Enable Additional Auth Providers in Firebase Console
1. Open [Firebase Console](https://console.firebase.google.com/) and select your project (`gen-lang-client-0549628275`).
2. Go to **Authentication -> Sign-in method**.
3. Ensure **Google** is enabled (already configured).
4. Enable **Email/Password** (click Add new provider -> Email/Password -> Enable -> Save).
5. *(Optional)* Enable **Phone** for Mobile OTP login:
   - Enable **Phone** in Sign-in method.
   - Add test phone numbers for development, or deploy on an authorized HTTPS domain with reCAPTCHA configured.
   - Note: Firebase Phone Auth includes a free daily SMS quota (10 SMS/day on Spark in many regions; Blaze gives 10,000 free verifications/month in supported countries).

---

## 3. Building the Android App (Capacitor)
Because this cloud sandbox does not include the Android SDK or JDK, the native Android project is scaffolded under `/android` and ready to compile locally on Windows, macOS, or Linux.

### Prerequisites (All Free)
- **Node.js 20+**
- **Android Studio** (includes Android SDK & Gradle)
- **JDK 17** (bundled with Android Studio)

### Step A: Sync Web Build to Android
If building a standalone APK that sends photo uploads to your Render backend, set `VITE_API_BASE_URL` before `npm run build` (e.g. `VITE_API_BASE_URL=https://your-app.onrender.com npm run build`):
```bash
npm install
npm run build
npx cap sync android
```

### Step B: Build a Debug APK (For Quick Testing on Android Device)
```bash
cd android
./gradlew assembleDebug
```
Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`

### Step C: Generate a Release Signing Keystore (One-Time)
```bash
keytool -genkey -v \
  -keystore indian-bazaar-release.keystore \
  -alias indianbazaar \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```
Keep `indian-bazaar-release.keystore` and its passwords safe and **never commit them to Git**.

### Step D: Build a Signed Release APK
1. Open `android/` in **Android Studio** (`npx cap open android`).
2. Select **Build -> Generate Signed Bundle / APK...**
3. Choose **APK**, click **Next**.
4. Select `indian-bazaar-release.keystore`, enter your keystore & key passwords and alias (`indianbazaar`).
5. Choose **release** build variant and click **Create**.
   - Alternatively via CLI (after configuring `signingConfigs` in `android/app/build.gradle`):
     ```bash
     cd android
     ./gradlew assembleRelease
     ```
   - Output: `android/app/build/outputs/apk/release/app-release.apk`

### Step E: Generate an Android App Bundle (AAB) for Google Play Store
1. In **Android Studio**, choose **Build -> Generate Signed Bundle / APK...**
2. Select **Android App Bundle**, click **Next**.
3. Choose your keystore (`indian-bazaar-release.keystore`), select **release**, and click **Create**.
   - Or via Gradle CLI:
     ```bash
     cd android
     ./gradlew bundleRelease
     ```
   - Output: `android/app/build/outputs/bundle/release/app-release.aab`

---

## 4. Free vs Paid Services Summary
| Service | Tier | Cost | Notes |
|---|---|---|---|
| Render / Web Server + PWA | Free / Starter | Free | Serves frontend + `/api/upload-image` backend |
| Cloudinary Media CDN | Free Plan | Free | Permanent HTTPS images with `quality: "auto"` & `fetch_format: "auto"` |
| Firebase Auth (Email & Google) | Spark | Free | Unlimited MAU up to 50k/mo |
| Cloud Firestore | Spark | Free | 50k reads, 20k writes, 20k deletes/day |
| Phone OTP Auth | Spark / Blaze | Limited Free | 10 SMS/day free; higher volume requires Blaze |
| Google Play Developer Account | One-time | $25 USD | Required only if publishing AAB to Google Play Store |
