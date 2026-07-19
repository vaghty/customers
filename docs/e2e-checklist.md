# Vaghty Clients — Manual E2E Checklist

The scripted end-to-end pass for the clients app (Phase 9, task 2). Run it against a live
backend before any release. It proves the MVP **definition of done** (roadmap §1) end-to-end.
Automated unit coverage lives in the Vitest suites (`yarn test`); this document covers the
flows that only a real browser + backend can exercise.

> Browser-based QA (this checklist, plus the Phase 8 mobile/RTL and Lighthouse tables) is run
> manually by the owner. Fill the **Result** column with ✅ / ❌ and a note per run.

## Prerequisites

| # | Item | How |
| --- | --- | --- |
| 1 | Backend up | `cd backend && docker-compose up` — Postgres, Redis, API on `http://localhost:3000` |
| 2 | Seeded, **approved** provider | Use the backend seed/fixtures; note the provider `username` (referred to below as `{username}`) |
| 3 | Mock payment gateway | Backend `.env`: `PAYMENT_PROVIDER=mock` (no real Zarinpal call) |
| 4 | Frontend on **:5173** | `cd clients && yarn dev` — **must** be port 5173; the backend payment callback 302-redirects to `http://localhost:5173/payment/{success,failure}` |
| 5 | `.env` present | `clients/.env` with `VITE_API_BASE_URL=http://localhost:3000/api/v1` and `VITE_UPLOADS_BASE_URL=http://localhost:3000` (see `.env.example`) |
| 6 | OTP code source | OTP is readable from the backend dev logs (no real SMS in dev) |
| 7 | Two browsers/profiles | For the concurrency race (row 2) and polling propagation (row 9) — e.g. one normal window + one incognito |

## Scenarios

Each row: **Steps → Expected → Result**.

| # | Scenario | Steps | Expected | Result |
| --- | --- | --- | --- | --- |
| 1 | **Full booking happy path** | Open `/{username}` → tick 1–2 services → pick a free slot (or tap «برو به اولین زمان آزاد») → tap «رزرو …» → log in via phone → OTP → in the hold sheet tap «پرداخت» → complete the mock gateway | Live duration/price sum; slot highlights green; OTP sheet appears mid-flow; hold sheet shows a `mm:ss` countdown; gateway redirect lands on `/payment/success` showing **رزرو قطعی شد** + the provider's **phone** (`tel:` link); reservation then appears in `/profile` → رزروها | ☐ |
| 2 | **Second-browser concurrency race** | Two browsers hold the *same* slot; browser A completes payment first; browser B then taps «رزرو …» / «پرداخت» | B gets a clean **«این زمان دیگر آزاد نیست»** toast, selection clears, grid refetches — never a broken state or 500 | ☐ |
| 3 | **Hold expiry** | Start a booking to open the hold sheet; do nothing; let the countdown reach `۰۰:۰۰` | Countdown hits zero → «مهلت پرداخت تمام شد» → sheet closes + grid refetches; the slot returns to free (backend auto-release) | ☐ |
| 4a | **Cancel within window** | In `/profile` → رزروها, on a `confirmed` reservation **≥180 min** before start, tap «لغو رزرو» → confirm | Status flips to «لغو توسط شما»; page-1 list refetches | ☐ |
| 4b | **Cancel after window** | Same, but on a reservation **<180 min** before start | Backend's Persian **CANCEL_WINDOW_CLOSED** message shown («مهلت لغو این رزرو به پایان رسیده است.»); reservation stays confirmed | ☐ |
| 5 | **Dispute flow** | On a `no_show_client` reservation, tap «اعتراض» → enter a reason (10–1000 chars) → submit | Reason <10 or >1000 blocked client-side; valid reason submits → «اعتراض شما ثبت شد.» | ☐ |
| 6 | **Report provider no-show** | On a `confirmed` reservation whose start time has passed, tap «گزارش عدم حضور ارائه‌دهنده» → confirm | «گزارش شما ثبت شد.»; list refetches | ☐ |
| 7 | **Logout / login persistence** | Log in; hard-reload the page; then «خروج از حساب» | Session survives the reload (refresh-token restore, no re-login); logout returns to landing in the anonymous state («ورود» shown) | ☐ |
| 8 | **Payment failure path** | Start a booking → «پرداخت» → cancel/fail at the mock gateway | Lands on `/payment/failure` → «پرداخت انجام نشد» + «مبلغی از حساب شما کسر نشده است.»; CTA returns to the provider page | ☐ |
| 9 | **Polling propagation** | Browser A views `/{username}`; browser B books one of A's visible free slots | Within ≤20 s (polling) A's grid shows that slot red «رزرو شده» with no user action in A | ☐ |
| 10 | **Unknown username** | Open `/{does-not-exist}` (also try a pending/suspended provider) | Friendly 404 «چنین صفحه‌ای پیدا نشد.» — identical for not-found and non-approved providers | ☐ |

## PWA (added with the installable-app work)

Ordered so a failure short-circuits the rest. Rows 1–4 are desktop Chrome against
`yarn build && yarn preview`; rows 5+ need real devices.

| # | Scenario | Steps | Expected | ✅/❌ |
|---|---|---|---|---|
| P1 | **Build output** | `yarn build`, inspect `dist/` | `sw.js`, `manifest.webmanifest`, `workbox-*.js` present; the precache manifest lists `index.html`, all `assets/*`, both `fonts/*.woff2`, all `icons/*` — and **no `.map` files** | ☐ |
| P2 | **Installability** | DevTools → Application → Manifest | No errors; icons render; "Installable" with no warnings; Service Workers shows scope `/`, status activated | ☐ |
| P3 | **`/sw.js` is not the SPA shell** | `curl -I https://vaghty.com/sw.js`, then `curl -I https://vaghty.com/sw-typo.js` | First: `Content-Type: application/javascript` + `Cache-Control: no-store`. Second: **404, not `text/html`**. A `text/html` here silently disables all future updates | ☐ |
| P4 | **Availability is never cached** | Load `/{username}`, watch the Network panel across several 20 s polls | Availability requests always hit the network; never `(from ServiceWorker cache)`. Application → Cache Storage contains **zero JSON entries** — only `vaghty-uploads-v1` with images | ☐ |
| P5 | **Offline shell** | DevTools offline → reload `/{username}` | Shell renders; offline bar «اتصال اینترنت برقرار نیست…» appears above the header; last-fetched rows stay visible; **no** Chrome dino | ☐ |
| P6 | **Offline navigation** | Still offline, visit `/`, `/login`, `/profile`, `/payment/success`, `/nonexistent-user` | Each renders the shell (friendly 404 for the last) | ☐ |
| P7 | **Reconnect** | Restore the network | Offline bar clears and availability refetches within a tick — not after a full 20 s interval | ☐ |
| P8 | **No request replay** | Go offline, trigger 3–4 authed requests, come back online | **No replayed requests** in the network log, and the session is still valid. If the token family were being replayed you would be logged out of every device — that is the tell | ☐ |
| P9 | **Update flow** | Deploy a rebuilt `dist` with one changed string; reload once | «نسخهٔ جدید آماده است» banner appears; the page has **not** reloaded itself | ☐ |
| P10 | **Update deferral** | Tap «بعداً», then reload; repeat 3× | Dismisses cleanly and the app keeps working on the old bundle; banner returns on reload; after the 3rd dismissal it becomes non-dismissible | ☐ |
| P11 | **Update applied** | Tap «بروزرسانی» | Page reloads, new string visible, waiting worker gone, old precache cleaned up | ☐ |
| P12 | **No update prompt during payment** | Trigger an update while sitting on `/payment/success` | Banner does **not** appear | ☐ |
| P13 | **iOS install** *(real device — the Simulator reproduces neither A2HS nor eviction)* | Safari → Share → Add to Home Screen | Icon is the clock mark on indigo, label «وقتی», not a URL. Launches with no Safari chrome; splash uses `#fafafb` | ☐ |
| P14 | **iOS safe areas** | Notched iPhone, portrait then landscape | Bottom nav clears the home indicator; header clears the status bar; in landscape content clears the notch on the **right** (RTL). Open a sheet: footer buttons sit above the home indicator | ☐ |
| P15 | **iOS offline** | Airplane mode, relaunch from the home screen | Shell loads, offline bar shows | ☐ |
| P16 | **iOS payment from installed PWA** ⚠️ | Book → pay → return, launched from the home screen | **Record what actually happens.** The redirect is expected to land in Safari rather than the PWA (separate storage jars), so `/payment/success` shows its generic-success state instead of the itemised one. No payment should be lost and no error should show. Write the observed behaviour into `clients/CLAUDE.md` | ☐ |
| P17 | **iOS instructions accuracy** | Trigger the install sheet on the target iOS version | The three steps match what iOS actually renders, including the English "Add to Home Screen" / "Add" labels | ☐ |
| P18 | **Android install** | Chrome on a real device, on `/` after ≥2 visits | Install bar appears per policy — and **never** on `/{username}` or `/payment/*`. Installing fires `appinstalled` and the bar never returns | ☐ |
| P19 | **Android icon + theming** | Launch from the launcher | `display: standalone`; `theme_color` `#4f46e5` tints the status bar; maskable icon is not cropped (DevTools → Manifest → "Show only the minimum safe area for maskable icons") | ☐ |
| P20 | **Install guide — Instagram in-app browser** ⚠️ | Open a provider link from an Instagram bio on a real phone, go to `/`, footer → «راهنمای نصب» | Guide opens with the **«اول این صفحه را در Safari باز کنید»** branch (Chrome equivalent on Android) — *not* add-to-home-screen steps, which are impossible there. This is the highest-traffic case for this product | ☐ |
| P21 | **Install guide — reachable after dismissal** | Dismiss the install banner, then footer → «راهنمای نصب» | Guide still opens. Also confirm it opens while an update banner is showing — the guide is mounted independently of the banner | ☐ |
| P22 | **Install guide — per-OS branches** | Open the guide on iOS Safari, Android Chrome, an in-app browser, and desktop | Each shows steps that match that browser's real UI, with the share/menu glyph on the first step. On Chromium a «نصب» button appears above the steps and triggers the native prompt | ☐ |
| P23 | **Install guide — already installed** | Launch from the home screen, then open the guide | Shows «نصب شده است» and the tips section — no install steps, no benefits list | ☐ |
| P24 | **Dev-scope collision** | `VITE_PWA_DEV=1 yarn dev` in both apps; open `clients.localhost:5173` then `providers.localhost:5174`; then plain `localhost:5173` | Two independent registrations; reloading the first still serves the clients bundle. On plain `localhost` the dev guard unregisters rather than serving a stale sibling shell | ☐ |

## Cross-references (run separately, not duplicated here)

- **Mobile & RTL on-device QA** — roadmap `docs/roadmap.md` → *Phase 8 results §5* (safe-area insets,
  OTP autofill, `tel:` links, grid momentum, sheet-over-keyboard, long-name ellipsis, Persian
  digits, error boundary, offline message).
- **Lighthouse (mobile)** — roadmap `docs/roadmap.md` → *Phase 8 results §6* (`/` Perf ≥ 95,
  `/{username}` Perf ≥ 90, A11y ≥ 95), run on `yarn preview` + local backend.

## Sign-off

- [ ] All scenario rows above pass.
- [ ] `yarn lint && yarn test && yarn build` clean.
- [ ] MVP definition of done (roadmap §1) demonstrated end-to-end.
- Run date: ____________   Tester: ____________   Backend commit: ____________
