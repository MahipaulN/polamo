# Polamo

Fresh eggs, milk, ghee, coconut water, fruits and vegetables, bought straight from farms around Bengaluru and delivered the same day. No middle shop: a farmer's ₹6 egg reaches the buyer at ₹8 instead of ₹10.

This is a **front-end only** build (React + Vite, JavaScript/JSX). All data lives in the browser for now, behind one data layer (`src/lib/store/`) that a real backend can replace later without changing the screens.

## Android app

**Download:** [Polamo.apk (latest)](https://github.com/MahipaulN/polamo/releases/latest/download/Polamo.apk), or see all versions on the [Releases page](https://github.com/MahipaulN/polamo/releases).

To install: open the link on your Android phone, download `Polamo.apk`, open it, and allow "Install unknown apps" for your browser or Files app when asked. Newer releases install over older ones.

How it's made: the same web app wrapped with [Capacitor](https://capacitorjs.com/) (`android/`). Every push to `main` makes GitHub Actions run the tests, build, sign and publish a new release (`.github/workflows/android.yml`). In the app, Google sign-in uses Android's own account picker (`@capgo/capacitor-social-login`).

**Google sign-in in the app needs one Google Cloud entry:** Credentials → Create credentials → OAuth client ID → **Android**, package name `com.polamo.app`, SHA-1 `AC:BF:7D:EA:D2:38:89:1F:E0:94:48:1A:EC:96:88:F8:53:54:A3:0B`. That SHA-1 belongs to the release key, which lives only in the repo's secrets (`POLAMO_KEYSTORE_BASE64`, `POLAMO_KEYSTORE_PASSWORD`) and the owner's private backup, never in git. Forks build with a debug key: the APK installs, but Google sign-in won't work there.

Build locally (needs JDK 21 and the Android SDK): `npm run build && npx cap sync android && cd android && ./gradlew assembleRelease`.

## Run it

```powershell
npm install
npm run dev
```

Open http://localhost:5173. Other commands: `npm test` (152 tests), `npm run build` (production build into `dist/`), `npm run preview`.

## What's in it

**Buyers**
- Home page with the "where the ₹2 goes" scroll story, delivery-area check, and the privacy promise
- Shop with search, categories, "in stock" and "fresh today" filters, price sort, freshness stamps, stock left
- Cart with a free-delivery progress bar: within 3 km from ₹100, 3–10 km from ₹400, nothing beyond 10 km
- Checkout: sign-in, map pin (OpenStreetMap), landmark, UPI or cash on delivery. Orders close at 6 pm IST.
- Live order tracking: placed → accepted → packed → on the way → delivered, messages from the shop, UPI pay link + QR, call/WhatsApp the shop, cancel while new
- English, ಕನ್ನಡ, हिन्दी; light/dark; installable app (PWA) that works offline for browsing

**Owner (`/admin`, demo PIN 1234 — change it in Settings)**
- Today: new / to pack / on the way / delivered, earnings, cash still to collect, low stock, pause ordering
- Orders: one big button for the next step, mark paid, quick messages to the buyer, open the pin in a map
- Products: stock +/−, "restocked today", add/edit with a camera photo shrunk to ≤150 KB WebP
- Settings: UPI ID, shop phone, FSSAI number, base location, order hours, delivery rules, PIN
- Earnings per day with best sellers

## Privacy, as built

- No phone number is ever asked for.
- The buyer's saved address stays on their own phone.
- An order's name and location are kept apart from the order and erased the moment it is delivered, cancelled or rejected; anything older than 24 hours is erased automatically.
- New-order alerts never contain the buyer's name or location.

## Turn on Google sign-in (free, about 5 minutes)

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → create a project (no billing needed).
2. **APIs & Services → OAuth consent screen**: choose *External*, fill in the app name (Polamo), support email, and publish it.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
4. Under **Authorised JavaScript origins** add `http://localhost:5173` and your live address (for example `https://polamo.pages.dev`). No redirect URI is needed.
5. Copy the client ID, then copy `.env.example` to `.env.local` and paste it after `VITE_GOOGLE_CLIENT_ID=`. On Cloudflare Pages, add the same variable under *Settings → Environment variables*.
6. Restart `npm run dev`. The checkout and "You" pages now show Google's own button, in the chosen language.

Polamo keeps only the Google account id and first name, on the phone. Never the email or Google's token. Signing out stops Google from signing the next person in automatically, and deleting the account also removes Polamo from the person's Google permissions. Without a client ID, the demo sign-in appears instead.

## What is simulated until there is a backend

| Thing | Now | Later |
|---|---|---|
| Data | Each browser keeps its own copy in IndexedDB (tabs on the same device stay in sync, writes never clash) | Real database, so the owner's phone sees buyers' orders |
| Google sign-in | Real Google button; the token is checked for issuer, app and expiry in the browser | A backend also verifies Google's signature before trusting the identity |
| Admin lock | 4–6 digit PIN on the device | Real owner account |
| Owner alerts | Sound + banner while the admin is open | Push / Telegram alerts |

Because data is per-browser, **a buyer's order only reaches the owner when both use the same browser** — fine for demos and testing, not for real customers yet.

## Deploy for free

`npm run build`, then upload `dist/` to Cloudflare Pages (free, commercial use allowed). Set the build command to `npm run build` and the output folder to `dist`. `public/_redirects` already sends every route to the app.

## Owner notes

- Use a free UPI **business** ID (PhonePe Business, Paytm for Business or Google Pay for Business): personal UPI IDs cap incoming payments per day.
- Selling milk and ghee needs at least basic FSSAI registration; add the number in Settings and it shows in the footer.
- Kannada and Hindi text should get a read-through by a native speaker before launch.
