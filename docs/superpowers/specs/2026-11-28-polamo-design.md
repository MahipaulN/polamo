# Polamo — Design (MVP)

Date: 2026-11-28 · Status: draft for owner approval

## 1. Intent and the why

Polamo is the owner's own direct-to-home fresh-produce shop. The owner buys eggs, milk,
coconut water, ghee, fruits and vegetables from local farmers and sells them straight to
households, skipping the retail shop's markup.

> Farmer sells an egg at ₹6 → owner sells to a shop at ₹8 → shop sells at ₹10.
> Polamo: farmer ₹6 → owner → household at **₹8**. The buyer saves ₹2; the owner earns the same.

The app exists to make that one shop easy to order from, cheap to run (₹0), fast on a
low-end Android phone, and trustworthy about privacy. The model "can be changed later"
(e.g. back to a multi-farmer marketplace), so the design should not block that, but the MVP
focuses only on the single-seller shop.

## 2. Goals

1. A buyer within 10 km can browse, sign in with Google, order, pay (UPI or cash) and get
   **same-day** delivery, tracking status live.
2. The owner gets an instant alert for each new order and runs everything (stock, prices,
   orders, payments, daily earnings) from an admin screen on their phone.
3. Customer privacy is enforced by the system, not by good intentions:
   - no phone number is ever collected;
   - the buyer's location is visible only to the buyer and the owner, only while the order
     is active, and is erased on delivery (with an automatic fallback);
   - personal data never appears in chat alerts, links or logs.
4. Total running cost ₹0: no paid plans, no credit card, no per-transaction fees.
5. Feels warm, earthy, handcrafted and premium, and stays fast on a ₹8,000 Android phone on
   patchy 4G.

## 3. Non-goals (MVP)

- Farmer accounts, farmer onboarding or farmer dashboards (farmers supply the owner offline).
- Multi-seller cart, commission logic.
- Payment gateway or automatic payment confirmation.
- Phone number / SMS OTP verification.
- Ratings & reviews.
- Subscriptions (Phase 2 — see §11).
- Delivery-helper role (owner delivers; see §11).
- Next-day / scheduled-slot ordering.

## 4. Anti-goals (a failure even if it "works")

- A buyer's location or name still readable after delivery, or readable by anyone other than
  the buyer and the owner.
- Any personal detail landing in a Telegram message, URL query string, analytics or log.
- A buyer being able to change prices, totals or skip the distance/minimum rules from their phone.
- Anything that silently starts costing money (a service that needs a card on file).
- A heavy, janky site on a cheap phone — animation that costs usability.
- A generic template / stock e-commerce look.

## 5. Constraints

| Area | Decision | Free-tier facts checked 2026-11-28 |
|---|---|---|
| Hosting | Cloudflare Pages, `*.pages.dev` subdomain | Free, commercial use allowed |
| Server code | Cloudflare Pages Functions (API) + one Cloudflare Worker (hourly cron) | Free: 100k requests/day, 10 ms CPU per request, 5 cron triggers/account |
| Database | Firebase Firestore (Spark plan, Standard edition) | 50k reads, 20k writes, 20k deletes per day; 1 GiB stored; 10 GiB egress/month |
| Sign-in | Firebase Auth, Google provider only | Free on Spark |
| Photos | Cloudflare Workers KV, served via edge cache | Free: 100k reads/day, 1k writes/day, 1 GB |
| Owner alerts | Telegram bot | Free |
| Maps | OpenStreetMap tiles + Leaflet | Free (respect OSM tile usage policy; low volume) |
| Payments | UPI deep link + QR to owner's UPI ID; Cash on Delivery | No fee |
| Distribution | Installable PWA | No store fee |

Rejected because they now need a paid plan or card: Firebase phone auth (Blaze only),
Cloud Storage for Firebase (Blaze only since Feb 2026), Firebase Cloud Functions (Blaze),
WhatsApp Business API (per-message charges), Cloudflare R2 (card required to enable).

**Owner-side notes (not code):**
- Use a free **UPI business/merchant ID** (PhonePe Business, Paytm for Business or Google Pay
  for Business) rather than a personal UPI ID: personal IDs typically cap ~20 incoming
  payments/day and RuPay-credit-card UPI can't pay personal IDs. Confirm current terms.
- Selling packaged/dairy food needs at least basic **FSSAI registration**; the app shows the
  owner's FSSAI number in the footer if set in settings.

## 6. Approaches considered

- **A. Firebase (Auth + Firestore) + Cloudflare (Pages, Functions, KV, cron Worker). Chosen.**
  Firestore gives live order status and offline caching for free; Cloudflare gives free
  hosting, trusted server code and photo storage. Trade-off: two free accounts to manage.
- **B. Cloudflare only (D1 + own Google OAuth).** One account, but no realtime out of the box,
  more auth code to get right and maintain.
- **C. Firebase only.** Ruled out: Functions and Storage require the Blaze plan.

The owner delegated the "how" ("everything work on yourself"); A is the builder's call.

## 7. What the owner decided

- Single seller: the owner. Farmers are offline suppliers.
- Categories: Eggs, Milk, Coconut Water, Ghee, Fresh Fruits, Fresh Vegetables.
- Sign-in with Google. No phone OTP.
- Payment to the owner via UPI in the app, or COD; owner marks paid.
- Delivery by the owner, **same day**, within **10 km max**.
- Free delivery rules: **≤ 3 km → minimum bill ₹100; 3–10 km → minimum bill ₹400**.
- Freshness: milk restocked daily; other items every 3–4 days, or as demand dictates.
- The owner must **not** be able to see the buyer's phone number (so none is collected).
- Name shown in the UPI app is acceptable.
- Location: concern is both **someone seeing it** and **it being kept**.
- New-order notification to the owner (owner asked for WhatsApp; replaced by Telegram for ₹0 —
  see §8.6).

## 8. The design

### 8.1 Architecture

```
Buyer / Owner phone (PWA: React + Vite + TS)
   │  Firebase Auth (Google)  ──► ID token
   │  Firestore SDK: reads products, settings; live-listens to own orders
   │  POST /api/orders (ID token) ─────────────────┐
   ▼                                               ▼
Cloudflare Pages (static app)        Pages Functions (/api/*)
                                       • verify Firebase ID token (Google JWKS)
                                       • price/stock/distance/minimum/cut-off checks
                                       • Firestore REST transaction (service account)
                                       • Telegram alert (no personal data)
                                       • /api/img/:id  → KV + edge cache
                                       • /api/admin/img (owner only) → KV
Cloudflare Worker (cron, hourly) ──► Firestore REST: purge personal data > 24 h,
                                     release stock of stale unaccepted orders
```

Repo layout (monorepo, npm workspaces):

- `apps/web` — the PWA (buyer + owner admin in one app, admin routes gated).
- `apps/web/functions` — Cloudflare Pages Functions.
- `workers/purge` — the cron Worker.
- `packages/shared` — Zod schemas, pricing/distance/minimum rules, types (used by app and server
  so the rules are written once).
- `firestore.rules`, `firestore.indexes.json` — deployed with the Firebase CLI (free).

Tech: React 18, Vite, TypeScript strict, Tailwind CSS, vite-plugin-pwa, TanStack Query,
Zod, react-i18next, Motion (Framer Motion) for UI, GSAP + ScrollTrigger and Lenis on the
home page only, Leaflet + OSM.

### 8.2 Data model (Firestore)

```
settings/shop            (public read; admin write)
  name, upiId, upiPayeeName, fssaiNumber?, base: {lat, lng},
  orderingOpen: bool, openFrom: "07:00", cutoff: "18:00", timezone: "Asia/Kolkata",
  rules: { nearKm: 3, nearMin: 100, maxKm: 10, farMin: 400, roadFactor: 1.3 },
  shopPhone (owner's public number for "Call/WhatsApp Polamo")

categories/{id}          (public read; admin write)
  name {en,kn,hi}, icon, sort, active

products/{id}            (public read; admin write)
  categoryId, name {en,kn,hi}, description {en,kn,hi}?, unit: "dozen"|"litre"|"kg"|"piece"|"500g"...,
  price (paise, int), compareAtPrice? (paise; "shop price" to show the saving),
  stock (int), restockedAt (timestamp), source? ("Hoskote farm"), imageId?, active, sort

orders/{orderId}         (read: owner of order or admin; create: server only; update: admin, rules-limited)
  uid, number (human short #), createdAt, status, statusHistory[{status, at}],
  items[{productId, name, unit, price, qty}], subtotal, deliveryFee (always 0 in MVP),
  total, distanceKm (1 decimal), distanceBand ("0-3"|"3-10"), area? (coarse label, see 8.5),
  payment: { method: "upi"|"cod", status: "unpaid"|"paid", buyerRef? (UPI ref last digits) },
  quickMsg?: { code, at }   // owner→buyer canned messages
  piiPurged: bool

orders/{orderId}/private/contact   (read: order owner or admin; write: server create, admin delete)
  name, lat, lng, landmark, addressLine

admins/{uid}             (no client read except self-check; set manually once via script)
counters/orders          (server only; next order number)
stats/{yyyy-mm-dd}       (admin read; server/admin write) — orders, revenue, paid, cod, items sold
```

Personal data lives **only** in `orders/{id}/private/contact`, so deleting one document
removes all of it. The Firebase Auth record (Google email/name) is held by Google Auth; the
app never copies email into Firestore. Buyers can delete their account from the profile
screen (deletes Auth user; their order docs keep no PII after delivery anyway).

Prices are integers in paise everywhere.

### 8.3 Order lifecycle

`placed → accepted → packed → out_for_delivery → delivered`; side exits `rejected` (owner)
and `cancelled` (buyer, only while `placed`; or owner any time before delivered).

- **Placing (server, `/api/orders`):** verify ID token → load settings + products →
  check ordering is open and before cut-off (IST) → recompute distance with
  `haversine × roadFactor` from base → reject if > maxKm → pick minimum (≤ nearKm → nearMin,
  else farMin) → reject if subtotal < minimum → Firestore transaction: verify stock for each
  line, decrement stock, increment counter, create order + private/contact → send Telegram
  alert → return order id.
- **Stock** is reserved on placement and restored on `rejected`/`cancelled` (admin client
  does this in a transaction; cron also restores stock for `placed` orders older than 24 h and
  marks them `cancelled`).
- **Status changes** are written by the admin client directly; rules allow only valid forward
  transitions and only the `status`, `statusHistory`, `payment.status`, `quickMsg` fields.
- **Delivered:** the admin client, in one batch, sets `status=delivered`, deletes
  `private/contact`, sets `piiPurged=true`. Same for `rejected`/`cancelled`.
- **Fallback purge (cron Worker, hourly):** any order with `piiPurged=false` and
  `createdAt` older than 24 h → delete `private/contact`, set `piiPurged=true`.
- **Payment:** owner marks `paid` manually (any status). COD orders are marked paid on delivery.

### 8.4 Distance & minimum rules (shared package)

- Buyer sets the delivery point by tapping "Use my location" (one-time browser geolocation)
  or dragging a pin on a Leaflet/OSM map; plus required landmark/address text.
- `distanceKm = haversine(base, point) × 1.3`, rounded to 0.1 km.
- `> 10 km` → "We don't deliver here yet."
- `≤ 3 km` and subtotal `< ₹100`, or `3–10 km` and subtotal `< ₹400` → checkout blocked, cart
  shows "Add ₹X more for free delivery." Delivery is always free in the MVP (no fee path).
- Same code runs in the browser (for instant feedback) and on the server (authoritative).

### 8.5 Privacy design

- **No phone number collected.** Contact: buyer → owner via "Call Polamo" / "WhatsApp Polamo"
  (`tel:` / `wa.me` to the shop number). Owner → buyer via canned in-app messages
  ("On my way", "At your gate", "Can't find you — please call us") shown live on the order.
- **Location storage:** the buyer's saved delivery point and landmark live in their own
  browser storage (`localStorage`), never in a server profile. "Forget my address" clears it.
  It is sent only inside an order's `private/contact`.
- **Who can read:** Firestore rules — `private/contact` readable only by `request.auth.uid ==
  order.uid` or an admin, and only while the parent order status is not terminal.
- **Owner's view:** the admin order card shows name + landmark; the map/coordinates are behind
  an "Open in map" button that opens an OSM/geo: link built on tap (never stored in a URL
  shared anywhere). It is available from `placed` (builder call) so the owner can judge the
  delivery before accepting.
- **Coarse area for stats:** `area` = distance band only ("0–3 km"); no locality name, no
  rounded coordinates.
- **Alerts:** Telegram message = `New order #142 · ₹240 · 2.1 km · UPI · open admin` + link to
  `/admin/orders/<id>` (the id is not personal). Nothing else.
- **Logs:** server code never logs request bodies; errors log order id only.
- **Checkout notice:** "📍 Your location is used only to deliver this order. Only Polamo sees
  it, and it's erased on delivery."
- **Privacy page** in plain language (EN/KN/HI).

### 8.6 Owner alerts

Telegram bot (owner creates it via BotFather, pastes token + chat id into Cloudflare
environment secrets). WhatsApp automated messages were requested but cost money via Meta's
API, and click-to-chat would expose the buyer's number; Telegram keeps ₹0 and privacy.
The admin screen also shows a live new-order list with a sound + vibration when open.

### 8.7 Payments (UPI)

- At checkout the buyer picks **UPI** or **Cash on Delivery**.
- UPI: after the order is placed, the order screen shows
  - a **"Pay ₹240 with UPI app"** button: `upi://pay?pa=<upiId>&pn=<payeeName>&am=240.00&cu=INR&tn=Polamo%20%23142`
    (amount and order number only — no personal data);
  - a **QR code** of the same URI (generated client-side), with "Scan from any UPI app" —
    recommended path on desktop and when the deep link fails;
  - an optional field "UPI reference (last 6 digits)" to help the owner match.
- The owner verifies in their UPI/bank app and taps **Mark paid**.

### 8.8 Screens

**Buyer**
1. **Home** — story-led hero ("From the farm to your door, ₹2 less an egg"), how it works
   (3 steps), today's fresh picks, categories, delivery-area checker, trust/privacy strip.
   This is the only page with scroll storytelling (GSAP/ScrollTrigger + Lenis).
2. **Shop / category** — product grid: photo, name, price per unit, "shop price" struck through
   (if set) with saving, stock left ("12 left" / "Sold out"), freshness badge ("Fresh today"
   for milk restocked today; "Restocked 2 days ago" otherwise), add/stepper. Search, category
   chips, filters: in stock, fresh today, price sort.
3. **Product sheet** — larger photo, description, source ("From a farm near Hoskote"), unit, add.
4. **Cart** — lines, subtotal, minimum progress bar ("Add ₹60 more for free delivery").
5. **Checkout** — sign in with Google (if not), delivery point (map pin / my location, landmark,
   address line, name), distance result, payment method, privacy notice, place order.
   Closed / after cut-off → "We're closed for today — orders open at 7:00 AM."
6. **Order** — live status timeline, owner's quick messages, pay with UPI / QR, call/WhatsApp
   Polamo, cancel (while placed).
7. **My orders** — list (status, total, date).
8. **Profile** — language, forget my address, sign out, delete account, privacy page.

**Owner (admin, `/admin`, admins only)**
1. **Today** — big tiles: new orders, to pack, out, delivered, earnings today (paid / COD
   due), low-stock list. Toggle "Ordering open".
2. **Orders** — live list by status; order card with big buttons: Accept / Reject → Packed →
   Out for delivery → Delivered; Mark paid; quick messages; Open in map.
3. **Products** — list with quick stock +/- and price edit; "Restocked today" one-tap;
   add/edit product (camera photo → client-side WebP ≤ ~150 KB → upload; name in EN with
   optional KN/HI; category; unit; price; shop price; stock; source).
4. **Settings** — shop name, UPI ID/payee name, base location (pin), hours/cut-off, delivery
   rules, shop phone, FSSAI number.
5. **Earnings** — per day: orders, revenue, paid vs COD, top items (from `stats`).

### 8.9 Design direction: "Farm"

- **Feel:** warm, handcrafted, premium; like a well-kept farm-stand label, not a supermarket app.
- **Tokens** (CSS variables + Tailwind theme), all text pairs ≥ WCAG AA 4.5:1:
  - soil `#3B2A1E` (primary text), soil-700 `#5A4030`
  - parchment `#F6EFE2` (background), cream `#FBF7EF` (cards)
  - leaf `#2F6B3A` (primary action; white text on it ≥ 4.5:1), leaf-100 `#E3EEDD`
  - sunrise `#F2B23A` (highlights/badges; used with soil text, never white)
  - sky `#3D7EA6` (links/info; on parchment ≥ 4.5:1 — verify in build)
  - clay `#B5532F` (errors/sold out)
  - Dark mode: deep soil background, parchment text, same hues lifted for contrast.
  - Exact values are verified by a contrast check script in CI.
- **Type:** display "Fraunces" (soft serif, variable), body "Hanken Grotesk"; Kannada
  "Noto Sans Kannada", Hindi "Noto Sans Devanagari", loaded only for the active language,
  `font-display: swap`, subset.
- **Texture & craft:** subtle paper grain (tiny tiled SVG/noise), hand-drawn line icons for
  categories (inline SVG), stamp-style badges ("Fresh today"), rounded organic card corners.
- **Motion:** purposeful and cheap — transform/opacity only; Motion for add-to-cart, cart bump,
  sheet open, status timeline; GSAP/ScrollTrigger + Lenis only on Home, lazy-loaded.
  Respect `prefers-reduced-motion` and `Save-Data` (disable Lenis and scroll scenes).
- **Performance budget:** initial JS ≤ 170 KB gzip for shop routes. To fit, the catalogue is
  read with **Firestore Lite** (no realtime); Firebase Auth loads at checkout/sign-in; the full
  Firestore SDK (live listeners) loads only on the order-tracking and admin routes. Home
  animation chunk lazy; LCP < 2.5 s on throttled "Slow 4G, mid-tier mobile"; images WebP with width/height set,
  lazy below the fold.
- **Languages:** English, Kannada, Hindi for all buyer and owner UI; product names entered in
  English with optional KN/HI.

### 8.10 PWA & offline

- Installable (manifest, icons, install prompt on 2nd visit).
- Offline app shell; last-seen products cached (Firestore persistence + SW); ordering requires
  network with a clear "You're offline" state.
- Web Push is **not** in the MVP: buyers see live status while the app is open; owner alerts
  go via Telegram.

### 8.11 Security

- Firestore rules: public read for `settings`, `categories`, `products` (active only for
  non-admins); `orders` read by owner/admin; no client creates of orders; admin updates limited
  to allowed fields and transitions; `private/contact` as in 8.5; `stats`, `admins`, `counters`
  locked.
- Pages Functions verify Firebase ID tokens (RS256, `aud`/`iss`/`exp`) against Google's JWKS,
  cached. Admin endpoints check `admins/{uid}`.
- Rate limit `/api/orders`: max 5 orders per uid per hour, tracked in a server-only
  `rate/{uid}` doc read and written inside the order transaction.
- CPU budget (10 ms/request on the free plan): cache the Google JWKS and the service-account
  access token in module scope; use WebCrypto only; keep per-request work to a few Firestore
  REST calls. Measure in `wrangler dev` and note in the README.
- Secrets (service account key, Telegram token) in Cloudflare env secrets only.
- Zod validation on every request body.

### 8.12 Keep-alive & ops

- Firestore on Spark does not pause, so no keep-alive ping is needed (the original ping was a
  Supabase concern).
- Cron Worker runs hourly (1 of 5 free cron triggers).
- Photos: each upload gets a new `imageId`, served from KV by `/api/img/:id` with
  `Cache-Control: public, max-age=31536000, immutable` and cached by the service worker, so
  repeat views don't spend KV reads (the Workers Cache API can't be relied on for
  `*.pages.dev`). 100k KV reads/day is ample for one 10 km shop.
- Seed script creates categories, sample products and settings.
- README covers: Firebase project setup, enabling Google sign-in, service account, Cloudflare
  Pages project + KV namespace + secrets, Telegram bot, making yourself admin.

## 9. Testing

- Unit tests (Vitest) for shared rules: distance, minimums, cut-off in IST, price totals,
  status transitions.
- Firestore rules tests with the Firebase emulator (free, local).
- API tests for `/api/orders` against the emulator.
- A small Playwright smoke test: browse → cart → checkout (emulator) → admin marks delivered →
  contact doc gone.
- Lighthouse mobile run in CI for the performance budget.

## 10. Builder's calls (made without asking the owner)

- Firebase + Cloudflare architecture (Approach A).
- Telegram instead of WhatsApp for owner alerts.
- Below-minimum orders are blocked, no delivery fee.
- Ordering cut-off 18:00 IST, opens 07:00; editable in settings.
- Road-distance approximation factor 1.3.
- Location stored on the buyer's device, not the server.
- Location visible to the owner from `placed` (so they can judge before accepting).
- 24 h fallback purge window; stale `placed` orders auto-cancel after 24 h.
- Buyer + owner UI in one PWA; admin behind `/admin`.
- Fonts, exact colour values, motion budget as in 8.9.
- Bengaluru assumed as the city (Kannada/Hindi/English); base pin set in settings.
- Firestore Lite for the catalogue, full SDK lazy-loaded, to meet the JS budget.
- Images in KV with immutable caching instead of edge Cache API.

## 11. Phase 2 (not built now; MVP shouldn't block)

- **Subscriptions** (e.g. 1 L milk every morning, pause on vacation days): planned
  `subscriptions/{id}` {uid, productId, qty, days, pausedDates[], startDate, active} and a
  cron job that generates daily orders. The address-on-device decision conflicts with
  subscriptions (they need a stored address); revisit then with explicit buyer consent.
- Delivery helper role (sees only active assigned orders' landmark/map, no stats).
- Web Push for buyer status updates.
- Ratings & reviews.
- Back to a multi-farmer marketplace if the model changes.
