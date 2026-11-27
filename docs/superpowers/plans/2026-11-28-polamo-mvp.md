# Polamo MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Polamo single-seller, same-day fresh-produce PWA (buyer shop + owner admin) that runs at ₹0 on Firebase Spark + Cloudflare free plans with system-enforced customer privacy.

**Architecture:** npm-workspaces monorepo. `packages/shared` holds every business rule (money, distance, minimums, hours, status transitions, Zod schemas, UPI URI, alert text) used by both the React PWA and the server. Cloudflare Pages serves `apps/web` and its `functions/` (order placement, buyer cancel, image upload/serve) which talk to Firestore over REST with a service account. A separate cron Worker purges personal data hourly. Firestore security rules enforce who reads what.

**Tech Stack:** Node 20+, TypeScript 5 (strict), React 18.3, Vite 6, Tailwind CSS 3.4, vite-plugin-pwa, react-router-dom 6, TanStack Query 5, Zod 3, react-i18next, Motion (`motion` package), GSAP 3 + ScrollTrigger, Lenis, Leaflet 1.9, `qrcode`, Firebase JS SDK 11 (Auth, Firestore, Firestore Lite), `jose` (server JWT), Wrangler, Vitest, `@firebase/rules-unit-testing`, Firebase CLI emulators (needs Java 11+), Playwright.

**Spec:** `docs/superpowers/specs/2026-11-28-polamo-design.md`

## Global Constraints

- ₹0: no service that needs a card or paid plan. Allowed: Firebase Spark (Auth Google provider, Firestore Standard), Cloudflare Pages + Pages Functions + Workers KV + one cron Worker, Telegram Bot API, OSM tiles.
- Money is integer **paise** everywhere (types, Firestore, API). Display via `formatINR`.
- Delivery rules defaults: `nearKm 3`, `nearMinPaise 10000`, `maxKm 10`, `farMinPaise 40000`, `roadFactor 1.3`. Delivery fee is always 0.
- Hours defaults: `openFrom "07:00"`, `cutoff "18:00"`, timezone Asia/Kolkata (fixed UTC+05:30, no DST). Server time is authoritative.
- Order statuses: `placed → accepted → packed → out_for_delivery → delivered`; exits `rejected` (admin), `cancelled` (buyer only while `placed`; admin any time before `delivered`).
- **No phone number field anywhere** in schemas, forms or storage.
- Personal data (`name, lat, lng, landmark, addressLine`) lives only in `orders/{id}/private/contact`; deleted on any terminal status; fallback purge after 24 h.
- Personal data never in: Telegram text, URLs/query strings, logs, analytics, `localStorage` keys other than the buyer's own saved address (`polamo.address.v1`).
- UPI URI: `upi://pay?pa=<upiId>&pn=<payeeName>&am=<rupees.2dp>&cu=INR&tn=Polamo%20%23<number>`.
- Telegram alert text exactly: `New order #<number> · ₹<total> · <distance> km · <UPI|COD> · <appUrl>/admin/orders/<orderId>`.
- Checkout privacy copy (EN): "📍 Your location is used only to deliver this order. Only Polamo sees it, and it's erased on delivery."
- Languages: `en`, `kn`, `hi` for all UI strings.
- Design tokens (spec §8.9): soil `#3B2A1E`, soil-700 `#5A4030`, parchment `#F6EFE2`, cream `#FBF7EF`, leaf `#2F6B3A`, leaf-100 `#E3EEDD`, sunrise `#F2B23A`, sky `#3D7EA6`, clay `#B5532F`; every text/background pair used ≥ 4.5:1 (adjust shade if a check fails and note it).
- Fonts: Fraunces (display), Hanken Grotesk (body), Noto Sans Kannada / Noto Sans Devanagari loaded only for that language.
- JS budget: shop routes initial JS ≤ 170 KB gzip; Firestore Lite for catalogue, Auth lazy at sign-in, full Firestore only on order/admin routes; GSAP/Lenis only on Home, lazy.
- Motion: transform/opacity only; honour `prefers-reduced-motion` and `navigator.connection.saveData` (no Lenis, no scroll scenes).
- Rate limit: 5 orders per uid per rolling hour.
- **Deviation from spec (builder call):** no `stats` collection; the Earnings screen computes per-day figures by querying that day's orders (non-personal fields survive purge). Keeps writes and code down.

## Review Focus

1. **Double-tap "Place order" / flaky network retry** → exactly one order. Pinned by Task 5 test `idempotent on clientOrderId`.
2. **Two buyers racing for the last unit** → one succeeds, the other gets `out_of_stock` with the product id; stock never goes negative. Pinned by Task 5 test `concurrent orders for last unit`.
3. **Price changed between adding to cart and checkout** → server rejects with `409 prices_changed` and current prices; client shows the new total before re-submitting. Pinned by Task 5 test `rejects stale expectedPrice` and Task 12 test `shows updated prices on 409`.
4. **Buyer's phone clock/timezone is not IST, or order lands at 17:59:59 vs 18:00:00** → server decides using IST; 18:00:00 is closed. Pinned by Task 2 test `cutoff boundary in IST regardless of host TZ`.
5. **Owner marks delivered on poor network** → status change and contact deletion are one atomic batch; rules refuse a terminal status while the contact doc still exists. Pinned by Task 3 test `terminal status requires contact deleted in same batch`.

---

## File Structure

```
package.json                     workspaces, root scripts
tsconfig.base.json               strict settings
firebase.json                    emulators (auth 9099, firestore 8080), rules path
firestore.rules
firestore.indexes.json
.github/workflows/ci.yml         typecheck, unit, rules tests, size check
packages/shared/src/
  money.ts distance.ts rules.ts hours.ts status.ts schemas.ts upi.ts alert.ts freshness.ts index.ts
packages/shared/test/*.test.ts
packages/server/src/             (imported by functions + purge worker)
  auth.ts          verifyFirebaseIdToken
  google-token.ts  getServiceAccessToken
  firestore.ts     FirestoreRest client (get, query, transaction, commit) + value codec
  telegram.ts      sendTelegram
  orders.ts        placeOrder, cancelOrderByBuyer (pure-ish, take deps)
  purge.ts         purgeStale
packages/server/test/*.test.ts
apps/web/
  index.html vite.config.ts tailwind.config.ts postcss.config.js
  public/ (icons, grain.svg, manifest assets)
  functions/api/orders.ts               POST place order
  functions/api/orders/[id]/cancel.ts   POST buyer cancel
  functions/api/img/[id].ts             GET image
  functions/api/admin/img.ts            POST image upload (admin)
  functions/_lib/env.ts                 Env type + deps factory
  src/main.tsx app.tsx routes.tsx
  src/styles/tokens.css index.css
  src/i18n/{index.ts,en.json,kn.json,hi.json}
  src/lib/firebase.ts      lazy loaders
  src/lib/api.ts           fetch wrappers with ID token
  src/lib/address-store.ts device-only address
  src/lib/cart-store.ts
  src/lib/image-compress.ts
  src/lib/motion-prefs.ts
  src/features/catalogue/  hooks.ts ProductCard.tsx ShopPage.tsx ProductSheet.tsx FreshnessBadge.tsx
  src/features/cart/       CartPage.tsx MinimumProgress.tsx
  src/features/checkout/   CheckoutPage.tsx LocationPicker.tsx
  src/features/orders/     OrderPage.tsx MyOrdersPage.tsx UpiPay.tsx StatusTimeline.tsx
  src/features/admin/      AdminGuard.tsx TodayPage.tsx OrdersPage.tsx OrderCard.tsx order-actions.ts
                           ProductsPage.tsx ProductForm.tsx SettingsPage.tsx EarningsPage.tsx
  src/features/home/       HomePage.tsx scenes.ts
  src/features/profile/    ProfilePage.tsx PrivacyPage.tsx
  src/components/          Button.tsx Sheet.tsx Stepper.tsx Layout.tsx BottomNav.tsx Icon.tsx
  test/ (vitest + RTL) e2e/ (playwright)
workers/purge/src/index.ts  wrangler.toml
scripts/seed.ts make-admin.ts check-contrast.ts check-size.ts
README.md
```

---

### Task 1: Monorepo scaffold, tokens, CI

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `.gitignore`, `.editorconfig`, `apps/web/*` (Vite React TS template trimmed), `apps/web/tailwind.config.ts`, `apps/web/src/styles/tokens.css`, `scripts/check-contrast.ts`, `.github/workflows/ci.yml`, `README.md` (prerequisites section only)
- Test: `scripts/check-contrast.test.ts`

**Interfaces:**
- Produces: CSS variables `--soil --soil-700 --parchment --cream --leaf --leaf-100 --sunrise --sky --clay` (+ dark-mode overrides under `[data-theme=dark]` and `prefers-color-scheme`), Tailwind colors `soil, soil-700, parchment, cream, leaf, leaf-100, sunrise, sky, clay` mapped to those vars; `contrastRatio(hexA: string, hexB: string): number`; root scripts `typecheck`, `test`, `test:rules`, `check:contrast`, `check:size`.

- [ ] **Step 1:** `git init`, create workspaces `apps/*`, `packages/*`, `workers/*`; verify `node -v` ≥ 20 and `java -version` ≥ 11 (record in README prerequisites).
- [ ] **Step 2: Write failing test** `check-contrast.test.ts`: `contrastRatio('#000000','#FFFFFF')` ≈ 21; and for each pair in `USED_PAIRS` (`soil/parchment`, `soil/cream`, `soil-700/parchment`, `#FFFFFF/leaf`, `soil/sunrise`, `sky/parchment`, `clay/cream`, plus dark-mode pairs) ratio ≥ 4.5.
- [ ] **Step 3:** Run `npm test -w scripts` → FAIL (module missing).
- [ ] **Step 4:** Implement `contrastRatio` (WCAG relative luminance) and `USED_PAIRS` reading values from a single `tokens.ts` that `tokens.css` and Tailwind config are generated/kept in sync with (export the object; `tailwind.config.ts` imports it). Adjust any shade that fails; note changes in the spec's §8.9.
- [ ] **Step 5:** Run → PASS. `npm run typecheck` → 0 errors with `strict`, `noUncheckedIndexedAccess`.
- [ ] **Step 6:** CI workflow runs `typecheck`, `test`, `check:contrast`; later tasks add `test:rules` and `check:size`.
- [ ] **Step 7: Commit** `chore: scaffold monorepo, design tokens, contrast check`.

---

### Task 2: Shared business rules

**Files:**
- Create: `packages/shared/src/{money,distance,rules,hours,status,schemas,upi,alert,freshness,index}.ts`
- Test: `packages/shared/test/{money,distance,rules,hours,status,schemas,upi,alert,freshness}.test.ts`

**Interfaces (Produces):**
```ts
type LatLng = { lat: number; lng: number };
formatINR(paise: number): string                 // 24000 -> "₹240", 24050 -> "₹240.50"
paiseToRupeesString(paise: number): string       // 24000 -> "240.00"
haversineKm(a: LatLng, b: LatLng): number
deliveryDistanceKm(base: LatLng, point: LatLng, roadFactor: number): number // rounded to 0.1
type DeliveryRules = { nearKm: number; nearMinPaise: number; maxKm: number; farMinPaise: number; roadFactor: number };
type DistanceBand = '0-3' | '3-10';
type DeliveryEval =
  | { ok: true; band: DistanceBand; minimumPaise: number }
  | { ok: false; reason: 'too_far' }
  | { ok: false; reason: 'below_minimum'; band: DistanceBand; minimumPaise: number; shortfallPaise: number };
evaluateDelivery(distanceKm: number, subtotalPaise: number, rules: DeliveryRules): DeliveryEval
type Hours = { orderingOpen: boolean; openFrom: string; cutoff: string }; // "HH:MM" IST
orderingState(now: Date, hours: Hours): { open: true } | { open: false; reason: 'paused' | 'before_open' | 'after_cutoff'; reopens: string }
type OrderStatus = 'placed'|'accepted'|'packed'|'out_for_delivery'|'delivered'|'rejected'|'cancelled';
TERMINAL_STATUSES: readonly OrderStatus[]        // delivered, rejected, cancelled
canTransition(from: OrderStatus, to: OrderStatus, actor: 'admin'|'buyer'): boolean
nextStatus(s: OrderStatus): OrderStatus | null   // forward step for admin big button
// Zod: PlaceOrderRequestSchema, ProductSchema, ShopSettingsSchema, OrderSchema, ContactSchema, QuickMsgCode
buildUpiUri(p: { upiId: string; payeeName: string; amountPaise: number; orderNumber: number }): string
formatOrderAlert(p: { number: number; totalPaise: number; distanceKm: number; method: 'upi'|'cod'; orderId: string; appUrl: string }): string
freshness(restockedAt: Date, now: Date): { kind: 'fresh_today' } | { kind: 'restocked'; days: number } // IST calendar days
```
`PlaceOrderRequestSchema` = `{ clientOrderId: uuid, items: [{ productId: string, qty: int 1..50, expectedPricePaise: int ≥0 }] (1..30, duplicates merged by caller-side refine → reject), payment: 'upi'|'cod', contact: { name: 1..60 chars trimmed, lat: -90..90, lng: -180..180, landmark: 1..120, addressLine: 0..200 } }` — `.strict()` so unknown keys (e.g. `phone`) are rejected.
`QuickMsgCode` = `'on_my_way' | 'at_gate' | 'cant_find'`.

- [ ] **Step 1: Write failing tests** with these assertions:
  - `formatINR(24000) === '₹240'`, `formatINR(24050) === '₹240.50'`, `paiseToRupeesString(24000) === '240.00'`.
  - `haversineKm` MG Road (12.9756, 77.6050) → Indiranagar (12.9784, 77.6408) ≈ 3.89 ±0.05; `deliveryDistanceKm(same, 1.3)` = 5.1.
  - `evaluateDelivery(2.9, 9999, D)` → below_minimum, minimum 10000, shortfall 1; `(3.0, 10000, D)` → ok band `0-3`; `(3.1, 39999, D)` → below_minimum minimum 40000; `(10.0, 40000, D)` → ok `3-10`; `(10.1, 999999, D)` → too_far.
  - **`cutoff boundary in IST regardless of host TZ`**: with `process.env.TZ='America/New_York'`, `orderingState(new Date('2026-11-28T12:29:59Z'), defaults)` open (17:59:59 IST); `...T12:30:00Z` → closed `after_cutoff`, reopens "07:00"; `...T01:29:59Z` → `before_open`; `orderingOpen:false` → `paused`.
  - `canTransition`: admin `placed→accepted` true, `placed→packed` false, `packed→out_for_delivery` true, `out_for_delivery→delivered` true, admin `accepted→cancelled` true, admin `delivered→cancelled` false, buyer `placed→cancelled` true, buyer `accepted→cancelled` false, admin `placed→rejected` true.
  - `PlaceOrderRequestSchema` rejects a body with `contact.phone`, qty 0, qty 51, 31 items, duplicate productId, empty landmark.
  - `buildUpiUri({upiId:'polamo@ybl', payeeName:'Polamo Farm', amountPaise:24000, orderNumber:142})` === `upi://pay?pa=polamo%40ybl&pn=Polamo%20Farm&am=240.00&cu=INR&tn=Polamo%20%23142`.
  - `formatOrderAlert({number:142,totalPaise:24000,distanceKm:2.1,method:'upi',orderId:'abc',appUrl:'https://polamo.pages.dev'})` === `New order #142 · ₹240 · 2.1 km · UPI · https://polamo.pages.dev/admin/orders/abc`.
  - `freshness`: restocked 2026-11-28T00:30Z, now 2026-11-28T15:00Z → fresh_today; restocked 2026-11-26T05:00Z, now 2026-11-28T05:00Z → restocked days 2; restocked 2026-11-27T18:45Z (=00:15 IST 28th) now 2026-11-28T10:00Z → fresh_today.
- [ ] **Step 2:** `npm test -w packages/shared` → FAIL.
- [ ] **Step 3:** Implement. IST math: `istMinutes = (utcMinutesOfDay + 330) mod 1440`; IST date = `new Date(t + 330*60000)` read with UTC getters. Never use local-time getters.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(shared): pricing, distance, hours, status, schemas, upi, alerts`.

---

### Task 3: Firestore security rules

**Files:**
- Create: `firebase.json`, `firestore.rules`, `firestore.indexes.json`
- Test: `packages/rules-tests/test/rules.test.ts` (own workspace using `@firebase/rules-unit-testing`)

**Interfaces:**
- Consumes: data model of spec §8.2 (minus `stats`), status rules of Task 2 (re-expressed in rules language).
- Produces: deployed rule set; root script `test:rules` = `firebase emulators:exec --only firestore "npm test -w packages/rules-tests"`.
- Indexes: `orders` (uid asc, createdAt desc); (status asc, createdAt desc); (createdAt asc, piiPurged asc).

Rules summary to implement:
- `isAdmin()` = `exists(/databases/$(db)/documents/admins/$(request.auth.uid))`.
- `settings/*`, `categories/*`: read all; write admin.
- `products/*`: read if `resource.data.active == true || isAdmin()`; write admin.
- `orders/{id}`: read if owner (`resource.data.uid == request.auth.uid`) or admin; **create: never**; delete: never; update: admin only, `affectedKeys().hasOnly(['status','statusHistory','payment','quickMsg','piiPurged'])`, status transition must be allowed (encode the Task 2 table as a map lookup), and if new status is terminal then `!existsAfter(.../orders/$(id)/private/contact) && request.resource.data.piiPurged == true`.
- `orders/{id}/private/contact`: read if (owner or admin) and parent status not terminal; create/update: never (server only); delete: admin.
- `admins/{uid}`: read if `request.auth.uid == uid`; write never.
- `counters/*`, `rate/*`: no client access.

- [ ] **Step 1: Write failing tests:** anonymous can read active product, not inactive; non-admin can't write product; buyer reads own order, not another's; nobody can create an order; buyer can't update own order; admin `placed→accepted` OK; admin `placed→delivered` denied; admin update touching `total` denied; **`terminal status requires contact deleted in same batch`** — admin sets `delivered`+`piiPurged:true` without deleting contact → denied; same with batch deleting contact → allowed; buyer reads own contact while `placed` → allowed, after `delivered` (contact recreated by test via `withSecurityRulesDisabled`) → denied; stranger reads contact → denied; client read of `counters/orders` denied.
- [ ] **Step 2:** `npm run test:rules` → FAIL.
- [ ] **Step 3:** Write `firestore.rules`.
- [ ] **Step 4:** `npm run test:rules` → PASS. Add to CI (setup-java 17 + `firebase-tools`).
- [ ] **Step 5: Commit** `feat: firestore security rules with emulator tests`.

---

### Task 4: Server foundations (auth, Google token, Firestore REST)

**Files:**
- Create: `packages/server/src/{auth,google-token,firestore,telegram}.ts`
- Test: `packages/server/test/{auth,google-token,firestore,telegram}.test.ts`

**Interfaces (Produces):**
```ts
verifyFirebaseIdToken(token: string, projectId: string, opts?: { jwks?: JWTVerifyGetKey; emulator?: boolean }): Promise<{ uid: string }>
  // jose createRemoteJWKSet('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'), cached at module scope
  // checks alg RS256, iss https://securetoken.google.com/<projectId>, aud <projectId>, sub non-empty; emulator mode accepts unsigned tokens (alg none) only when emulator=true
getServiceAccessToken(sa: { client_email: string; private_key: string }, now?: () => number): Promise<string>
  // jose SignJWT RS256 → POST https://oauth2.googleapis.com/token; cache until exp-60s
type FsValue = ...; encodeDoc(obj): FsFields; decodeDoc(fields): object   // Firestore REST typed values incl. timestamp, integer, map, array, null
class FirestoreRest {
  constructor(o: { projectId: string; getToken: () => Promise<string>; baseUrl?: string }) // baseUrl for emulator http://127.0.0.1:8080
  get(path: string, txn?: string): Promise<{ data: object; updateTime: string } | null>
  query(structuredQuery: object, parent?: string): Promise<Array<{ path: string; data: object }>>
  beginTransaction(): Promise<string>
  commit(writes: FsWrite[], txn?: string): Promise<void>   // throws FsConflictError on ABORTED/FAILED_PRECONDITION
  rollback(txn: string): Promise<void>
}
helpers: updateWrite(path, data, opts?: { mask?: string[]; exists?: boolean }), deleteWrite(path), createWrite(path, data) // currentDocument.exists=false
sendTelegram(botToken: string, chatId: string, text: string, fetchImpl?: typeof fetch): Promise<void> // never throws; logs only "telegram_failed"
```

- [ ] **Step 1: Write failing tests:** `verifyFirebaseIdToken` with a local RS256 keypair JWKS: valid token → uid; wrong aud → throws; expired → throws; alg none without emulator → throws. `getServiceAccessToken` with mocked fetch: returns token, second call within expiry doesn't fetch again. `encodeDoc/decodeDoc` round-trip `{a:1, b:'x', c:[{d:true}], e:null, f:new Date(0)}` (integers as `integerValue`). `FirestoreRest` against emulator: create → get → `createWrite` on existing doc throws `FsConflictError`. `sendTelegram` with failing fetch resolves.
- [ ] **Step 2:** Run (`firebase emulators:exec --only firestore "npm test -w packages/server"`) → FAIL.
- [ ] **Step 3:** Implement. Keep each request's CPU small: no JSON re-serialisation loops; cache JWKS + token at module scope.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(server): token verification, service token, firestore REST client`.

---

### Task 5: Place order & buyer cancel

**Files:**
- Create: `packages/server/src/orders.ts`, `apps/web/functions/_lib/env.ts`, `apps/web/functions/api/orders.ts`, `apps/web/functions/api/orders/[id]/cancel.ts`
- Test: `packages/server/test/orders.test.ts`

**Interfaces:**
- Consumes: Task 2 (`PlaceOrderRequestSchema`, `deliveryDistanceKm`, `evaluateDelivery`, `orderingState`, `formatOrderAlert`), Task 4 (`FirestoreRest`, `sendTelegram`).
- Produces:
```ts
type OrderDeps = { fs: FirestoreRest; now: () => Date; notify: (text: string) => Promise<void>; appUrl: string };
type PlaceResult =
  | { ok: true; orderId: string; number: number }
  | { ok: false; status: 400|409|422|429; code: 'invalid'|'closed'|'too_far'|'below_minimum'|'out_of_stock'|'prices_changed'|'rate_limited'; detail?: unknown };
placeOrder(uid: string, body: unknown, deps: OrderDeps): Promise<PlaceResult>
cancelOrderByBuyer(uid: string, orderId: string, deps: OrderDeps): Promise<{ ok: true } | { ok: false; status: 403|404|409 }>
Env = { FIREBASE_PROJECT_ID; FIREBASE_SA_JSON; TELEGRAM_BOT_TOKEN; TELEGRAM_CHAT_ID; APP_URL; IMAGES: KVNamespace; FIRESTORE_EMULATOR_HOST?; AUTH_EMULATOR?: '1' }
makeDeps(env: Env): OrderDeps
```
- HTTP: `POST /api/orders` (Bearer ID token) → 201 `{orderId, number}` or error status with `{code, detail}`; `POST /api/orders/:id/cancel` → 200/403/404/409. 401 on bad token.

`placeOrder` algorithm (in one Firestore transaction, retry up to 3× on `FsConflictError`):
1. Zod-parse body → 400 `invalid`.
2. Read `settings/shop`; `orderingState(now)` closed → 422 `closed` with reason/reopens.
3. `distanceKm = deliveryDistanceKm(settings.base, contact, rules.roadFactor)`.
4. Begin txn; if `orders/{clientOrderId}` exists and its `uid` matches → return ok with existing id/number (idempotent); different uid → 409 `invalid`.
5. Read `rate/{uid}` (`times: Timestamp[]`); drop > 1 h old; if ≥ 5 → 429.
6. Read each product (active, stock ≥ qty) else 409 `out_of_stock` `{productIds}`; any `price !== expectedPricePaise` → 409 `prices_changed` `{prices: {id: price}}`.
7. `subtotal = Σ price×qty`; `evaluateDelivery` → 422 `too_far` / `below_minimum` with shortfall.
8. Read `counters/orders` (`next`, default 1).
9. Commit: update each product `stock -= qty` (with `currentDocument.updateTime` precondition), counter `next+1`, `rate/{uid}`, create `orders/{clientOrderId}` {uid, number, createdAt, status 'placed', statusHistory [{status, at}], items (name.en snapshot, unit, price, qty), subtotal, deliveryFee 0, total, distanceKm, distanceBand, payment {method, status 'unpaid'}, piiPurged false}, create `orders/{id}/private/contact`.
10. After commit, `notify(formatOrderAlert(...))` — failure doesn't fail the order.

`cancelOrderByBuyer`: txn; order missing → 404; uid mismatch → 403; status ≠ placed → 409; restore stock, set `cancelled` + history, delete contact, `piiPurged:true`.

Functions never log bodies; on error log `{route, orderId?, code}` only.

- [ ] **Step 1: Write failing tests** (emulator, seeded settings/products, fixed `now` at 10:00 IST, `notify` spy):
  - happy path → ok, number 1, stock decremented, contact doc exists, order has no `name`/`lat` keys, notify called with text containing no contact name/landmark.
  - **`idempotent on clientOrderId`**: same body twice → same orderId, stock decremented once, notify once.
  - **`concurrent orders for last unit`**: stock 1, two different uids `Promise.all` → exactly one ok, other `out_of_stock`; final stock 0.
  - **`rejects stale expectedPrice`** → 409 `prices_changed` with current price map; nothing written.
  - `closed` at 18:00 IST; `too_far` at 10.1 km; `below_minimum` 2 km with ₹99 → shortfall 100; inactive product → `out_of_stock`; 6th order within the hour → 429.
  - body with `contact.phone` → 400.
  - cancel: owner while placed → ok, stock restored, contact gone; after accepted → 409; other uid → 403.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `orders.ts`, then thin Pages Function handlers (`onRequestPost`) that do token check → call → map to `Response.json`.
- [ ] **Step 4:** Run → PASS. Manually `wrangler pages dev` + emulator, POST once, check CPU time in logs stays < 10 ms (note result in README).
- [ ] **Step 5: Commit** `feat: order placement and buyer cancel endpoints`.

---

### Task 6: Product images (compress, upload, serve)

**Files:**
- Create: `apps/web/src/lib/image-compress.ts`, `apps/web/functions/api/img/[id].ts`, `apps/web/functions/api/admin/img.ts`
- Test: `apps/web/test/image-compress.test.ts`, `packages/server/test/img-handlers.test.ts` (handlers' logic exported as `serveImage(kv, id)` / `uploadImage(kv, uid, isAdmin, bytes)` in `packages/server/src/images.ts`)

**Interfaces (Produces):**
```ts
compressToWebp(file: Blob, opts?: { maxBytes?: number /*153600*/; maxEdge?: number /*1200*/ }): Promise<Blob>
  // createImageBitmap → OffscreenCanvas/canvas; quality steps 0.8,0.7,0.6,0.5 then shrink edge ×0.8 until ≤ maxBytes
serveImage(kv: KVNamespace, id: string): Promise<Response>   // 200 image/webp, Cache-Control: public, max-age=31536000, immutable; 404 otherwise; id must match /^[a-f0-9]{32}$/
uploadImage(kv, bytes: ArrayBuffer, isAdmin: boolean): Promise<Response> // 403 if not admin; 413 if > 200 KB; 415 unless RIFF....WEBP magic; returns {imageId}
```
- [ ] **Step 1: Write failing tests:** compress a generated 3000×2000 canvas PNG (via `@napi-rs/canvas` or jsdom-canvas mock — pick `vitest-canvas-mock` + inject encoder for unit; real check in e2e) → result ≤ 153600 bytes and type `image/webp`; `serveImage` with bad id → 404, with stored id → headers as above; `uploadImage` non-admin → 403, 250 KB → 413, PNG bytes → 415, valid WebP → 200 + id stored.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat: client WebP compression and KV image storage`.

---

### Task 7: Purge cron Worker

**Files:**
- Create: `packages/server/src/purge.ts`, `workers/purge/src/index.ts`, `workers/purge/wrangler.toml` (cron `"0 * * * *"`)
- Test: `packages/server/test/purge.test.ts`

**Interfaces:**
- Produces: `purgeStale(fs: FirestoreRest, now: Date): Promise<{ purged: number; autoCancelled: number }>`.
  Query `orders` where `piiPurged == false` and `createdAt < now-24h` (limit 200 per run). For each: if status `placed` → restore stock, set `cancelled` + history; delete contact; set `piiPurged: true`. One transaction per order.
- [ ] **Step 1: Write failing tests:** order 25 h old `out_for_delivery` → contact deleted, status unchanged, piiPurged true; order 25 h old `placed` stock 2 qty 1 → cancelled, stock 3; order 23 h old → untouched; already purged → untouched; returns counts.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement + `scheduled()` handler logging only counts. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat: hourly personal-data purge worker`.

---

### Task 8: Web app shell, i18n, PWA, Firebase loaders

**Files:**
- Create: `apps/web/src/{main.tsx,app.tsx,routes.tsx}`, `src/styles/index.css`, `src/i18n/*`, `src/lib/{firebase.ts,api.ts,motion-prefs.ts}`, `src/components/{Button,Sheet,Stepper,Layout,BottomNav,Icon}.tsx`, `apps/web/vite.config.ts` (vite-plugin-pwa), `public/` icons, `scripts/check-size.ts`
- Test: `apps/web/test/i18n.test.ts`, `apps/web/test/motion-prefs.test.ts`, `scripts/check-size.test.ts`

**Interfaces (Produces):**
```ts
getFirestoreLite(): Promise<Firestore /* firebase/firestore/lite */>
getFirestoreFull(): Promise<Firestore /* firebase/firestore, persistentLocalCache */>
getAuthLazy(): Promise<Auth>                          // connects emulators when import.meta.env.VITE_USE_EMULATORS === '1'
useAuthUser(): { user: User | null; loading: boolean } // subscribes only after getAuthLazy resolved (triggered by first call)
signInWithGoogle(): Promise<User>                      // signInWithPopup, fallback signInWithRedirect on popup-blocked
apiFetch<T>(path: string, init: RequestInit & { auth?: boolean }): Promise<{ ok: true; data: T } | { ok: false; status: number; code: string; detail?: unknown }>
useReducedMotion(): boolean    // prefers-reduced-motion OR saveData
i18n: namespaces single 'translation'; detection order localStorage('polamo.lang') → navigator → 'en'
Routes: / (Home), /shop, /shop/:categoryId, /cart, /checkout, /orders, /orders/:id, /profile, /privacy, /admin, /admin/orders, /admin/orders/:id, /admin/products, /admin/products/:id, /admin/settings, /admin/earnings — all lazy route chunks
```
- Layout: parchment background with grain (`public/grain.svg`, tiled, 4% opacity), BottomNav (Shop, Cart with count, Orders, Profile) on buyer routes; admin layout with big-tile nav. Buttons min height 48 px, icon + text.
- Fonts via Google Fonts CSS with `display=swap`; Kannada/Devanagari stylesheet appended only when language switches to `kn`/`hi`.
- Offline: `useOnline()` (navigator.onLine + events) drives a "You're offline" banner; checkout's Place button and admin write buttons disable while offline.
- PWA: manifest name "Polamo", theme `#2F6B3A`, background `#F6EFE2`; precache app shell; runtime cache `/api/img/*` CacheFirst (max 120 entries); install prompt shown on 2nd visit (`polamo.visits` counter).
- [ ] **Step 1: Write failing tests:** `useOnline` flips on `offline`/`online` events; every key in `en.json` exists in `kn.json` and `hi.json` and vice versa (no empty strings); `useReducedMotion` true when matchMedia reduce or `navigator.connection.saveData`; `check-size` fails when a fake shop entry chunk set exceeds 170 KB gzip.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (Kannada/Hindi strings: natural translations, reviewed later by the owner — list in README "needs native review"). **Step 4:** Run → PASS; `npm run build -w apps/web && npm run check:size` passes; add `check:size` to CI.
- [ ] **Step 5: Commit** `feat(web): app shell, i18n, PWA, lazy firebase`.

---

### Task 9: Catalogue (shop, product sheet, freshness)

**Files:**
- Create: `src/features/catalogue/{hooks.ts,ShopPage.tsx,ProductCard.tsx,ProductSheet.tsx,FreshnessBadge.tsx,filter.ts}`
- Test: `apps/web/test/catalogue.test.tsx`, `apps/web/test/filter.test.ts`

**Interfaces:**
- Consumes: `getFirestoreLite`, `freshness`, `formatINR`, `ProductSchema`.
- Produces:
```ts
useShopSettings(): UseQueryResult<ShopSettings>          // staleTime 5 min
useCategories(): UseQueryResult<Category[]>
useProducts(): UseQueryResult<Product[]>                  // active only, sort asc; staleTime 60 s
type ProductFilter = { q: string; categoryId?: string; inStockOnly: boolean; freshTodayOnly: boolean; sort: 'default'|'price_asc'|'price_desc' };
filterProducts(list: Product[], f: ProductFilter, now: Date, lang: 'en'|'kn'|'hi'): Product[] // q matches any language name, case/diacritic-insensitive
```
- Card: photo (`/api/img/<id>`, width/height set, lazy below fold), name in current language (fallback en), `₹/unit`, struck "shop price" + "Save ₹X" when `compareAtPrice > price`, stock ("12 left", "Only 3 left" ≤ 3 in clay, "Sold out" disables add), FreshnessBadge (stamp style: "Fresh today" sunrise; "Restocked N days ago" leaf-100), add/stepper (Motion scale bump, none when reduced motion). Category chips with hand-drawn SVG icons.
- [ ] **Step 1: Write failing tests:** `filterProducts` by Kannada name query, inStockOnly drops stock 0, freshTodayOnly uses IST, price sort; ProductCard renders "Sold out" and disabled button at stock 0, "Save ₹2" with compareAt 1000 price 800, kn name when lang kn and en fallback when kn missing.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(web): catalogue with freshness and filters`.

---

### Task 10: Cart

**Files:**
- Create: `src/lib/cart-store.ts`, `src/features/cart/{CartPage.tsx,MinimumProgress.tsx}`
- Test: `apps/web/test/cart.test.ts`, `apps/web/test/minimum-progress.test.tsx`

**Interfaces (Produces):**
```ts
type CartLine = { productId: string; qty: number; pricePaise: number }; // price snapshot = expectedPricePaise
cartStore: { lines(): CartLine[]; add(p: Product): void; setQty(id: string, qty: number): void; remove(id): void; clear(): void; replacePrices(map: Record<string, number>): void; subscribe(fn): () => void }
useCart(): { lines; subtotalPaise; count; ...actions }        // useSyncExternalStore; persisted to localStorage 'polamo.cart.v1'
```
- Qty capped at min(50, product.stock). MinimumProgress uses `evaluateDelivery` with the saved address distance if known, else shows both thresholds ("Free delivery from ₹100 within 3 km, ₹400 up to 10 km").
- [ ] **Step 1: Write failing tests:** add twice → qty 2; setQty 0 removes; cap at stock; `replacePrices` updates price and subtotal; persistence round-trip; MinimumProgress with distance 2 km & subtotal ₹40 shows "Add ₹60 more for free delivery" and progress 40%.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(web): cart with minimum-order progress`.

---

### Task 11: Checkout (sign-in, location, place order)

**Files:**
- Create: `src/lib/address-store.ts`, `src/features/checkout/{CheckoutPage.tsx,LocationPicker.tsx}`
- Test: `apps/web/test/address-store.test.ts`, `apps/web/test/checkout.test.tsx`

**Interfaces:**
- Consumes: `useCart`, `useShopSettings`, `signInWithGoogle`, `useAuthUser`, `apiFetch`, `deliveryDistanceKm`, `evaluateDelivery`, `orderingState`.
- Produces:
```ts
type SavedAddress = { name: string; lat: number; lng: number; landmark: string; addressLine: string };
addressStore: { get(): SavedAddress | null; set(a: SavedAddress): void; forget(): void } // key 'polamo.address.v1' only
<LocationPicker value={LatLng|null} onChange={(p: LatLng) => void} base={LatLng} /> // Leaflet + OSM tiles, lazy chunk; "Use my location" (one-shot getCurrentPosition, timeout 10 s); draggable pin; 10 km circle around base
```
- Flow: closed state from `orderingState(new Date())` (client hint only) → sign-in button if no user → name, map pin, landmark, address line → live distance + `evaluateDelivery` message → payment radio (UPI / Cash on delivery) → privacy notice (exact copy) → "Place order" (disabled while submitting; `clientOrderId = crypto.randomUUID()` generated once per checkout visit and reused on retry) → on 201 clear cart, save address (checkbox "Remember on this phone", default on), navigate `/orders/:id`. Error mapping: `prices_changed` → `replacePrices` + banner "Prices changed — please check your total"; `out_of_stock` → mark lines, banner; `closed`/`too_far`/`below_minimum`/`rate_limited` → friendly i18n messages.
- [ ] **Step 1: Write failing tests:** addressStore writes only `polamo.address.v1`; forget removes it. Checkout (mock `apiFetch`): renders privacy copy exactly; Place disabled when below minimum; double click sends one request; retry after network error reuses same clientOrderId; **`shows updated prices on 409`** → new subtotal visible and button re-enabled; there is no input with name/label containing "phone".
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(web): checkout with device-only address and privacy notice`.

---

### Task 12: Order tracking & UPI payment

**Files:**
- Create: `src/features/orders/{OrderPage.tsx,MyOrdersPage.tsx,UpiPay.tsx,StatusTimeline.tsx,hooks.ts}`
- Test: `apps/web/test/order-page.test.tsx`

**Interfaces:**
- Consumes: `getFirestoreFull`, `buildUpiUri`, `formatINR`, `apiFetch` (cancel).
- Produces: `useOrder(id): { order: Order | null; loading }` (onSnapshot), `useMyOrders(uid)` (query uid, createdAt desc, limit 20).
- OrderPage: StatusTimeline (5 steps, current animated with Motion; rejected/cancelled shown as terminal state), latest `quickMsg` as a banner ("On my way", "At your gate", "Can't find you — please call us"), UpiPay when method upi & unpaid: big button `href=buildUpiUri(...)`, QR (`qrcode` toDataURL, lazy) labelled "Scan from any UPI app" (the spec's optional "UPI reference" field is dropped — builder call; the owner matches by amount + note `Polamo #142`), "Call Polamo" `tel:` and "WhatsApp Polamo" `https://wa.me/<shopPhone>?text=Order%20%23<number>` (number only), Cancel while `placed`.
- [ ] **Step 1: Write failing tests** (mock hooks): UPI button href equals Task 2 expected URI for order 142 ₹240; WhatsApp link text contains only order number; Cancel visible only for placed; quickMsg `at_gate` renders its i18n string; paid order hides UpiPay.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(web): live order tracking and UPI pay`.

---

### Task 13: Admin — guard, Today, Orders

**Files:**
- Create: `src/features/admin/{AdminGuard.tsx,TodayPage.tsx,OrdersPage.tsx,OrderCard.tsx,order-actions.ts}`, `scripts/make-admin.ts`
- Test: `apps/web/test/order-actions.test.ts` (against emulator via rules-unit-testing admin context), `apps/web/test/order-card.test.tsx`

**Interfaces:**
- Consumes: `getFirestoreFull`, `canTransition`, `nextStatus`, `TERMINAL_STATUSES`.
- Produces:
```ts
useIsAdmin(): { isAdmin: boolean; loading: boolean }   // reads admins/{uid}
advanceOrder(db, orderId: string): Promise<void>       // nextStatus; if next is 'delivered' → batch: status, history, piiPurged true, delete contact; COD → payment.status 'paid'
rejectOrCancel(db, orderId: string, to: 'rejected'|'cancelled'): Promise<void> // transaction: restore stock, status, history, delete contact, piiPurged
markPaid(db, orderId: string): Promise<void>
sendQuickMsg(db, orderId: string, code: QuickMsgCode): Promise<void>
openInMapUrl(c: { lat: number; lng: number }): string  // `geo:${lat},${lng}?q=${lat},${lng}` on Android UA, else `https://www.openstreetmap.org/?mlat=..&mlon=..#map=18/..`
make-admin.ts: `npx tsx scripts/make-admin.ts <uid>` writes admins/<uid> with service account (or emulator)
```
- Today: tiles New / To pack / Out / Delivered today, Earnings today (paid, COD due), low stock (≤ 3), "Ordering open" toggle (writes `settings/shop.orderingOpen`). New-order sound + `navigator.vibrate(200)` on snapshot additions while open.
- OrderCard: number, items, total, distance band, payment chip, name + landmark (from contact, only fetched when card expanded), big next-step button labelled by next status, Reject (placed) / Cancel (before delivered) with confirm sheet, Mark paid, quick message buttons, "Open in map" (URL built on tap, `window.open`).
- [ ] **Step 1: Write failing tests:** `advanceOrder` from out_for_delivery → delivered, contact gone, piiPurged true, COD paid; `rejectOrCancel` restores stock; non-admin `advanceOrder` rejected by rules; `openInMapUrl` both branches; OrderCard doesn't request contact until expanded (spy).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(admin): orders dashboard with privacy-preserving delivery`.

---

### Task 14: Admin — Products, Settings, Earnings

**Files:**
- Create: `src/features/admin/{ProductsPage.tsx,ProductForm.tsx,SettingsPage.tsx,EarningsPage.tsx,earnings.ts}`
- Test: `apps/web/test/earnings.test.ts`, `apps/web/test/product-form.test.tsx`

**Interfaces:**
- Consumes: `compressToWebp`, `/api/admin/img`, `ProductSchema`, `ShopSettingsSchema`, `LocationPicker`.
- Produces: `summarizeDay(orders: Order[]): { orders: number; delivered: number; revenuePaise: number; paidPaise: number; codDuePaise: number; topItems: Array<{ productId: string; name: string; qty: number }> }` (revenue = delivered orders' totals; codDue = delivered COD unpaid).
- Products list: quick stock −/+ (transaction increment), price edit inline, "Restocked today" one-tap (sets `restockedAt` now). Form: camera input (`accept="image/*" capture="environment"`), category, unit select, price & shop price in ₹ (converted to paise), stock, source, names en (required) / kn / hi optional, active toggle; save < 60 s target: only photo, category, name, price, stock required.
- Settings: shop name, UPI ID + payee name, shop phone, FSSAI number, base pin (LocationPicker), openFrom/cutoff, delivery rules (₹ inputs → paise), all Zod-validated.
- Earnings: date picker (default today IST), query that day's orders by `createdAt` IST range, `summarizeDay`.
- [ ] **Step 1: Write failing tests:** `summarizeDay` mixed fixture (2 delivered UPI paid ₹240+₹150, 1 delivered COD unpaid ₹120, 1 cancelled ₹500) → revenue 51000, paid 39000, codDue 12000, orders 4, delivered 3; ProductForm converts "8" ₹ to 800 paise, requires en name, blocks save without photo for new product.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(admin): products, settings, earnings`.

---

### Task 15: Home page storytelling

**Files:**
- Create: `src/features/home/{HomePage.tsx,scenes.ts}`, hand-drawn SVG illustrations in `src/features/home/art/`
- Test: `apps/web/test/home.test.tsx`

**Interfaces:**
- Consumes: `useReducedMotion`, `useProducts` (today's fresh picks = `freshness` fresh_today, max 6), `useShopSettings`, `deliveryDistanceKm` (area checker using "Use my location" only, result not stored unless the buyer saves it at checkout).
- Produces: `initScenes(root: HTMLElement): () => void` — dynamic-imports `gsap`, `gsap/ScrollTrigger`, `lenis`; returns cleanup.
- Sections: hero ("From the farm to your door — ₹2 less an egg" with sunrise illustration, CTA Shop now), "How the ₹2 is saved" price-chain scene (farmer ₹6 → shop ₹10 crossed out → you ₹8; animated on scroll), how it works (Order by 6 pm → We pack fresh → Delivered today), fresh today strip, categories, delivery-area checker, privacy promise strip, FSSAI footer.
- Scenes are transform/opacity only; pinned section max one; no Lenis/scenes when `useReducedMotion()`; static layout must read fully without JS animation.
- [ ] **Step 1: Write failing tests:** with reduced motion `initScenes` is not called (spy on dynamic import module); price-chain copy renders "₹6", "₹10", "₹8"; area checker shows "We deliver to you" at 5 km and "Not yet in your area" at 12 km (mock geolocation).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; `check:size` still passes (scenes chunk excluded from shop-route budget).
- [ ] **Step 5: Commit** `feat(web): home page scroll story`.

---

### Task 16: Profile, privacy page, seed, e2e, deploy docs

**Files:**
- Create: `src/features/profile/{ProfilePage.tsx,PrivacyPage.tsx}`, `scripts/seed.ts`, `apps/web/e2e/smoke.spec.ts`, `playwright.config.ts`, `README.md` (full setup), `apps/web/wrangler.toml` (Pages config, KV binding `IMAGES`)
- Test: `apps/web/test/profile.test.tsx`, `apps/web/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: everything above.
- Profile: language switch (en/kn/hi), "Forget my address" (`addressStore.forget`), sign out, "Delete my account" (confirm sheet → `deleteUser`; requires recent login → reauth popup), link to Privacy. Privacy page: plain-language EN/KN/HI version of spec §8.5 (no phone collected; location only for delivery; who sees it; erased on delivery or within 24 h; what we keep; UPI shows your name to Polamo's bank app).
- `seed.ts`: settings defaults (Global Constraints values; base = placeholder Bengaluru pin 12.9716, 77.5946 to be changed in Settings), 6 categories with en/kn/hi names, ~12 sample products; `--emulator` flag.
- README: Firebase project (Spark), enable Google provider, authorized domain `<project>.pages.dev`, service account JSON → `wrangler pages secret put FIREBASE_SA_JSON`, KV namespace create + binding, Telegram BotFather + chat id, deploy rules (`firebase deploy --only firestore`), deploy Pages (`wrangler pages deploy apps/web/dist`), deploy purge worker, run make-admin, owner notes (UPI business ID, FSSAI), free-limit table.
- [ ] **Step 1: Write failing tests:** profile "Forget my address" clears storage; delete account calls `deleteUser`. E2E (emulators + `wrangler pages dev`): browse → add milk ×2 + eggs → checkout with emulator Google user, pin 2 km → place → order page shows "Placed" → admin user (made via make-admin) advances to delivered → buyer page shows "Delivered" → emulator REST check: `orders/<id>/private/contact` 404 and Telegram stub received text without the buyer's name.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** All green: `npm run typecheck && npm test && npm run test:rules && npm run check:contrast && npm run check:size && npx playwright test`.
- [ ] **Step 5:** Manual check on a throttled mobile profile (Chrome DevTools "Slow 4G" + 4× CPU) with Lighthouse: LCP < 2.5 s on `/shop`; record score in README.
- [ ] **Step 6: Commit** `feat: profile, privacy page, seed, e2e smoke, deploy guide`.
