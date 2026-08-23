# Vaghty Clients App

Public, mobile-first booking SPA (`vaghty.com/{username}`). Persian, RTL, pure Vite
static build — no SSR/Next.js. **Authoritative spec: `docs/roadmap.md`** — phase plan,
backend API contract (Appendix A), design tokens (Appendix B), coding-agent conventions
(Appendix D). Read it before changing anything; this file is a summary, not a
replacement.

## Locked constraints — do not violate (roadmap §2)

- **Allowed runtime dependencies: `react`, `react-dom`, `wouter`. Nothing else.** No
  axios/fetch wrapper libs, no state library, no i18n library, no date library, no
  component library (no shadcn/ui), no form library (no react-hook-form), no query
  library (no TanStack Query). This overrides the generic `frontend-engineering` /
  `frontend-ui-ux-design` personal skill defaults, which assume those libraries exist.
- Dev-only test deps (`vitest`, `@testing-library/react`, `jsdom`) must never enter the
  production bundle.
- **Persian only, RTL.** All copy lives in `src/lib/strings.ts`. Dates/numbers via native
  `Intl` (Jalali, `Asia/Tehran`) — timezone math lives only in `src/domain/time.ts`.
- **Money:** API returns Rial. The `÷10` → Toman conversion happens only in
  `formatToman` (`src/domain/money.ts`) — never inline elsewhere.
- **The amount charged is `money.payableNowRial`, never `totalPriceRial`.** The
  first is the deposit plus «ضمانت نوبت»; the second is the full salon price and on
  a 30% deposit is roughly three times larger. Every screen that quotes a price —
  the reserve bar, the checkout sheet, the success page, the bookings list — shows
  what was charged AND what is still owed at the chair. `checkoutLines` in
  `features/booking/HoldSheet.tsx` is the single derivation and is unit-tested.
- **A cancellation is priced, never blocked.** The four tiers and the penalty come
  from `GET /reservations/:id/cancellation-preview`; `CancelSheet` renders them
  before the client agrees. A bare «آیا مطمئن هستید؟» is asking someone to consent
  to a charge nobody has named.
- **`fetch` appears only in `src/api/`.**
- **Performance budget:** provider-route JS ≤ 85 KB gzip, CSS ≤ 15 KB gzip. Check the
  `yarn build` output after touching the main route. CSS has historically run within
  0.2 KB of its ceiling — treat it as a hard gate, not a guideline.
- **`/` is the discovery feed, not a landing page.** The marketing site is
  `inotex/landing/` and it addresses clients, providers and investors. A second
  marketing page inside the booking app is a duplicate that drifts, and it spends the
  app's most valuable route on copy the visitor has already read to get here. The
  home feed carries the sign-in and provider-signup links that used to live on it.
- **A sponsored search result carries a visible «تبلیغ» label.** Non-negotiable —
  `sponsored` is on every `SearchResultResponse` and the ordering is the product. The
  one-in-five density cap is enforced server-side; the app never decides how many.

## PWA invariants — do not violate

The app is installable and has an offline shell (`vite-plugin-pwa`, devDependency only —
runtime deps are still the three above). Three rules hold the whole design together:

1. **No API response is ever cached.** The service worker's last `runtimeCaching` rule is a
   `NetworkOnly` catch-all for everything cross-origin, and it is deliberately a catch-all so
   a caching rule cannot be added for the API by accident. Availability is polled every 20 s;
   a stale "free" slot means a client pays for an appointment that is already taken. The one
   exception, above that rule, is `/uploads/**` images — public by URL, no PII.
2. **No request replay, retry, or background sync.** Never add a Workbox `BackgroundSyncPlugin`
   or a retry plugin. The backend revokes the *entire refresh-token family* on refresh-token
   reuse, so a replayed request would sign the user out of every device.
3. **`registerType: 'prompt'`, never `autoUpdate`.** A tab must never swap its own JS
   mid-booking. `skipWaiting`/`clientsClaim` are both `false`; `applyUpdate()` in
   `src/pwa/registerPwa.ts` is the only thing that releases a waiting worker, and the prompt
   is suppressed entirely on `/payment/*`.

The install guide (`src/pwa/InstallGuide.tsx`) is per-OS and reachable two ways: the banner,
and a permanent «راهنمای نصب» link in the Footer — which is why it is mounted independently of
the banner. `src/pwa/platform.ts` distinguishes `ios-other` / `android-other` (in-app browsers
and non-Safari iOS) from the installable cases, because **most traffic to this app arrives in
Instagram's in-app browser, where add-to-home-screen does not exist**; those users get "open
this in Safari first" instructions rather than steps they cannot follow. The banner never fires
for them — only the manually-opened guide covers that case.

**Generated files — do not hand-edit.** `src/ui/`, `src/styles/system.css`,
`src/styles/brand.css`, `src/dev/SystemGallery.tsx`, `src/components/Brand*.tsx`,
`src/app/retireSplash.ts`, `public/favicon.svg`, `public/logo-*.svg` and
`public/icons/*` all come from `tools/ds/` and `tools/brand/` at the repo root and
are written identically into `providers/` too. Edit the generator, run
`node tools/ds-sync.mjs` / `node tools/brand-sync.mjs`; `yarn lint:tokens` fails on a
hand-edit. `src/api/generated.ts` comes from `yarn openapi` in `api/`, and
`src/api/types.ts` is a thin alias layer over it. `src/pwa/manifest.ts` and `src/pwa/denylist.ts` are imported
by *both* `vite.config.ts` and their unit tests; that is what makes them testable, so keep
them importable from `src/`.

**Unverified on device:** in iOS standalone mode the payment gateway redirect is expected to
land in Safari rather than the installed PWA (separate storage jars), so
`pendingReservation.take()` returns null and `PaymentSuccessPage` shows its generic-success
state instead of the itemised one. No payment is lost and no error shows, but confirm the
actual behaviour on a real device before advertising install on this app.

## Structure (feature-first)

```
src/
├── api/        # React-free typed fetch client (http.ts, per-domain modules, types)
├── auth/       # SessionProvider + in-memory/localStorage token store
├── ui/         # GENERATED design-system primitives — see below
├── components/ # this app's own components (Sheet, Toast, Lightbox, chrome)
├── domain/     # pure logic; imports nothing from api/ (ESLint-enforced)
├── application/# resource cache (SWR + dedupe), in-memory only
├── features/   # home (discovery feed) · provider-profile · booking · auth · account
├── lib/        # strings.ts, theme.ts, usePolling.ts, env.ts
└── styles/     # theme.css (this app's tokens) + GENERATED system.css / brand.css
```

## Dev setup

- Backend must be running on `http://localhost:3000` (`make up && make api` from the repo root).
- **Dev server must run on `:5173`** (`strictPort` in `vite.config.ts`) — the backend's
  payment callback redirects there by fixed URL; any other port breaks the payment flow.
- `.env`: `VITE_API_BASE_URL`, `VITE_UPLOADS_BASE_URL` (see `.env.example`).

## Scripts

`yarn dev` · `yarn build` (`tsc -b` + vite build) · `yarn preview` · `yarn lint` ·
`yarn format` · `yarn test` (Vitest, pure-logic unit suites). Manual E2E checklist:
`docs/e2e-checklist.md`.

## Design tokens — the contrast rule that outlives the port

The accent ramp moves to the landing site's azure during the Day 2–3 design port
(`docs/mvp/03-vaghty-design-and-architecture.md`). One rule survives the swap and
must not be dropped with the token that named it:

- **`--accent-500` (`#0ba3ff`) is NEVER text in light mode — 2.57:1.** Fill and
  stroke only. Light-mode accent text is `--accent-700` (`#005385`, 7.67:1).
- This replaces the identical ban on `#00b4d8` (2.33:1). Azure is *lighter* than
  the cerulean it replaces, so the hazard got worse, not better.
- In both themes the primary button is `--accent-500` fill with near-black ink
  (6.81:1) — the same declaration, no conditional. Hover inverts by theme:
  dark brightens `500 → 400`, light deepens `500 → 600`.
- Secondary ink in light mode is `--l-500` `#626e7e` (4.88:1), **not** `#6b7787`
  — that measured 4.28:1 and was caught by the audit before it shipped.

Every pair is asserted in `tools/contrast.mjs`. Run `node tools/contrast.mjs
--table` before changing any colour; it fails the build on a violation, and it
also fails if a *banned* pair ever becomes legible, so the ban can never quietly
turn into cargo cult.

## Local ports

`3000` api · `5173` customers (**strict**) · `5174` providers · `5175` landing ·
`5176` admin · `5432` postgres · `6379` redis · `8081` adminer · `9000/9001` minio.

`customers/` cannot move off 5173: the backend's payment-gateway callback
redirects to a fixed `http://localhost:5173/payment/...` URL. The landing site
was moved to 5175 for exactly that reason. `make doctor` from the repo root
reports what is bound.
