# Vaghty Clients App — MVP Execution Roadmap

This is the authoritative build plan for the **clients frontend** (`vaghty.com`) — the public, mobile-first booking app where clients browse a provider's page, pick services and a time slot, pay, and manage their reservations.

**Audience:** coding agents executing the build phase by phase. Every phase has an objective, ordered tasks, files to create, and acceptance criteria that must pass before moving on. Appendix A contains the full backend API contract (verified against `backend/src` — do not open backend code, everything you need is here). Appendix B contains the design tokens extracted from the approved mockups. Appendix D contains the coding conventions that apply to every phase.

**Reference designs (source of truth for look & behavior):**
- `html/provider-profile.html` — the exact target design of the provider booking page (the most important page).
- `html/design.html` — page anatomy, zone-by-zone explanation, and type/RTL principles.

---

## 1. Product summary & scope

Vaghty gives appointment-based professionals (barbers, therapists, makeup artists, …) a personal booking link `vaghty.com/{username}` with a live daily calendar and upfront payment. This app is the client-facing side. The backend (NestJS, `backend/`) is complete for everything this MVP needs and runs locally at `http://localhost:3000`.

### Routes (complete list)

| Route | Purpose |
| --- | --- |
| `/` | Landing page — product intro; login CTA, or profile button when authenticated |
| `/login` | Client login — phone number → OTP code → session |
| `/profile` | Client account — editable name, read-only phone, logout, reservations history |
| `/payment/success` | Post-payment redirect target from the backend (also handles `?status=pending`) |
| `/payment/failure` | Post-payment failure redirect target from the backend |
| `/{username}` | Provider public booking page (catch-all — **must be matched last**) |

The two `/payment/*` routes are required because the backend's payment callback 302-redirects the browser to `http://localhost:5173/payment/success` / `/payment/failure` (configured in `backend/.env`). **The dev server must run on port 5173.**

### MVP definition of done

A client on a phone can: open `vaghty.com/{username}` of a seeded, approved provider → see profile, services, and today's timetable → select services (durations & prices summing live) → pick a free slot (or jump to the next fitting one) → log in via OTP mid-flow → get a 10-minute hold with a visible countdown → pay through the (mock or sandbox Zarinpal) gateway → land on the success page → see the provider's phone number → find the reservation in `/profile` history → cancel it within the allowed window. Entirely in Persian, RTL, and within the performance budget below.

---

## 2. Locked decisions (do not revisit)

These were decided with the product owner. Deviating from them requires explicit approval.

1. **Adapt MVP to the current backend — no backend changes.**
   - **No wallet UI anywhere.** The backend has no wallet entity or endpoint. (Deferred — Appendix C.)
   - **All publicly busy slots render as red "Reserved".** The availability API merges held + confirmed reservations into one `busy` list and there is no WebSocket. The yellow "held" state is used **only** for the current user's own live hold. (Public held/reserved split deferred — Appendix C.)
   - **Real-time = polling.** Refetch availability every ~20 s while the timetable is visible (plus on tab focus and day change). The public rate limit (60 req/min/IP) is sized for exactly this.
2. **Persian-only, RTL.** `<html lang="fa" dir="rtl">`. Persian digits and Jalali (Shamsi) dates via native `Intl` — **no i18n library, no date library**. All user-facing copy lives in one strings module (`src/lib/strings.ts`) so English can be added later without refactoring.
3. **Prices display in Toman.** The API returns Rial everywhere (`priceRial`, `totalPriceRial`, `amountRial`). Divide by 10 **only inside the one money formatter** and label `تومان`. Never convert anywhere else; never send converted values to the API.
4. **Pure SPA.** Vite static build, no SSR/prerender in MVP. SEO/link-preview work is deferred (Appendix C).

### Stack (locked)

| Concern | Choice | Why |
| --- | --- | --- |
| Build | Vite (react-swc-ts template) | Fastest dev/build, smallest output, backend already assumes :5173 |
| UI | React 19 + TypeScript (`strict: true`) | Project mandate |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` | Project mandate; v4 has first-class CSS-variable theming for the design tokens |
| Routing | `wouter` (~2 KB gzip) | 6 routes total; React Router would be ~10× the size for nothing |
| Data fetching | Native `fetch` + small typed wrapper + purpose-built hooks | No axios / TanStack Query — see budget |
| State | React context for the auth session only; local component state elsewhere | App has no cross-cutting state beyond the session |
| Dates/numbers | Native `Intl` (`fa-IR`, `fa-IR-u-ca-persian`, `timeZone: 'Asia/Tehran'`) | Zero bytes, correct Persian digits & Jalali calendar |
| Font | Self-hosted Vazirmatn woff2 (400 + 700), `font-display: swap` | Matched Farsi/Latin family used by the mockups |
| Package manager | Yarn | Project mandate |
| Tests | Vitest (dev-only dependency) | Pure-logic unit tests (slot math, formatters) |

**Allowed runtime dependencies: `react`, `react-dom`, `wouter`. Nothing else.**
Dev dependencies allowed: `vite`, `@vitejs/plugin-react-swc`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `eslint` (+ typescript-eslint, react-hooks plugin, prettier), `vitest`, `vite-plugin-pwa` (justified below). Adding **any** other package requires written justification against the performance budget and owner approval. Explicitly banned: axios, lodash, moment/dayjs/date-fns, redux/zustand/jotai, i18next, styled-components/emotion, any component library, any icon library (inline the few SVGs needed).

### 2.1 Justification: `vite-plugin-pwa` (dev dependency)

Required by the dependency policy above. Added when the app was made installable.

**What it does here, and only here:** generates `sw.js` and `manifest.webmanifest` at build
time. Nothing it ships is imported by application code.

**Why not hand-written.** Every other piece of this feature *is* hand-written — the
registration and update handshake in `src/pwa/registerPwa.ts` is ~40 lines against the native
`navigator.serviceWorker` API, and the manifest is typed data in `src/pwa/manifest.ts`. The one
genuinely painful part is the precache manifest: it has to enumerate every content-hashed
chunk Rollup emits, including the lazy route chunks, and regenerate their revisions on every
build. Hand-maintaining that means writing a Rollup plugin to emit a build manifest and a
worker to consume it — reimplementing Workbox, with a bug surface, to avoid a build-time
dependency.

**Cost to the bundle: zero.** `strategies: 'generateSW'` emits `sw.js` and `workbox-*.js` as
separate top-level files that the app never imports. We deliberately do **not** use
`virtual:pwa-register`, which would pull `workbox-window` (~2 KB gzip) into the app bundle to
do what `registerPwa.ts` already does. Measured effect on the `/{username}` route: **+0.78 KB
gzip** (78.3 → 80.7 of an 85 KB budget), all of it our own code — Persian copy in `strings.ts`,
the connectivity hook, and two `lazy()` references. The PWA UI itself is a separate 1.5 KB
chunk that only loads when idle.

**Escape hatch:** removing the plugin means deleting the `VitePWA({...})` block and shipping
one build with `selfDestroying: true` first (see `docs/server.md` §9.2). The `src/pwa/` modules
have no dependency on it.

---

## 3. Performance budget (hard gates — checked in Phases 4, 8, 9)

- **Initial JS ≤ 85 KB gzip** total for the `/{username}` route (react + react-dom ≈ 45 KB of that). Check with `yarn build` output sizes.
- **CSS ≤ 15 KB gzip.**
- **Fonts:** ≤ 2 woff2 files, loaded with `font-display: swap`; no FOIT.
- **Route-level code splitting:** `/profile`, `/login`, `/payment/*`, and landing are `React.lazy` chunks; the provider page is the main chunk.
- **Lighthouse mobile ≥ 90** (Performance) on the provider page against the local backend.
- **No cumulative layout shift** on the provider page: skeletons reserve exact final dimensions.
- **No dependency creep:** `yarn why <pkg>` must trace every node_modules entry to the allowed lists above.

---

## 4. Architecture & folder layout

```
clients/
├── docs/roadmap.md              # this file
├── index.html                   # lang="fa" dir="rtl", meta/OG tags, font preload
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env.example                 # VITE_API_BASE_URL, VITE_UPLOADS_BASE_URL
└── src/
    ├── main.tsx                 # root render, SessionProvider, Router
    ├── app/
    │   ├── App.tsx              # route table (wouter <Switch>), lazy boundaries
    │   └── NotFound.tsx
    ├── api/                     # NO React in this folder — plain typed functions
    │   ├── http.ts              # fetch wrapper: base URL, x-lang, Bearer, ApiError, refresh-retry
    │   ├── types.ts             # every DTO from Appendix A
    │   ├── errors.ts            # ErrorCode union + ApiError class
    │   ├── auth.ts              # requestOtp, verifyOtp, refresh, logout
    │   ├── public.ts            # getProvider, getAvailability, getNextAvailable
    │   ├── clients.ts           # getMe, updateMe, getMyReservations
    │   ├── reservations.ts      # createHold, confirmReservation, releaseHold, cancel, getDetail, dispute, reportProviderNoShow
    │   └── payments.ts          # getPayment (used by pending-status polling)
    ├── auth/
    │   ├── session.tsx          # SessionProvider + useSession()
    │   └── tokenStore.ts        # access token in memory, refresh token in localStorage
    ├── components/              # dumb, reusable primitives only
    │   ├── Card.tsx  Button.tsx  Checkbox.tsx  Sheet.tsx
    │   ├── Skeleton.tsx  Spinner.tsx  ErrorState.tsx  EmptyState.tsx  Toast.tsx
    ├── features/
    │   ├── provider-profile/
    │   │   ├── ProviderPage.tsx         # route component, data orchestration
    │   │   ├── ProfileCard.tsx  ServicePicker.tsx  DayNav.tsx
    │   │   ├── HourGrid.tsx  Legend.tsx  ReserveBar.tsx
    │   │   ├── slotMath.ts              # PURE — the heart of the page (unit-tested)
    │   │   └── useAvailability.ts       # fetch + 20s polling + focus refetch
    │   ├── booking/
    │   │   ├── HoldSheet.tsx            # countdown + pay button
    │   │   ├── OtpSheet.tsx             # mid-flow login (wraps features/auth logic)
    │   │   ├── PaymentSuccessPage.tsx  PaymentFailurePage.tsx
    │   │   └── pendingReservation.ts    # localStorage handoff across the gateway redirect
    │   ├── auth/
    │   │   ├── LoginPage.tsx  PhoneStep.tsx  CodeStep.tsx
    │   │   └── useOtpFlow.ts            # shared by LoginPage and OtpSheet
    │   ├── account/
    │   │   ├── ProfilePage.tsx  NameEditor.tsx
    │   │   ├── ReservationList.tsx  ReservationItem.tsx  StatusChip.tsx
    │   └── landing/LandingPage.tsx
    ├── lib/
    │   ├── strings.ts           # ALL fa copy, keyed; the only place UI text lives
    │   ├── format.ts            # formatToman, formatDuration, faDigits, formatPhone
    │   ├── time.ts              # Tehran/Jalali helpers (Appendix A.8 semantics)
    │   └── usePolling.ts        # visibility-aware interval hook
    ├── styles/theme.css         # @theme tokens (Appendix B) + @font-face + base styles
    └── assets/fonts/            # Vazirmatn-Regular.woff2, Vazirmatn-Bold.woff2
```

Dependency direction (enforced by review): `features → components/lib/api/auth`; `api` and `lib` import nothing from React-land (`lib/usePolling.ts` is the one React hook exception); `components` import only `lib`.

---

## Phase 0 — Scaffold & tooling

**Objective:** a running empty app on `http://localhost:5173` with Tailwind v4, strict TS, lint/format, and env config.

**Tasks**
1. Scaffold Vite in `clients/` (it already contains `docs/` and an empty `src/` — scaffold in a temp dir and move files in, or run `yarn create vite . --template react-swc-ts` and merge): `package.json` (`"name": "vaghty-clients"`), `index.html`, `vite.config.ts`, `tsconfig.json`, `src/main.tsx`.
2. `vite.config.ts`: `@vitejs/plugin-react-swc`, `tailwindcss()` from `@tailwindcss/vite`, `server: { port: 5173, strictPort: true }`.
3. `tsconfig.json`: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `verbatimModuleSyntax`, path alias `@/* → src/*`.
4. ESLint flat config (typescript-eslint recommended-type-checked + react-hooks) + Prettier. Scripts: `dev`, `build`, `preview`, `lint`, `format`, `test`.
5. `index.html`: `<html lang="fa" dir="rtl">`, `<title>وقتی — رزرو آنلاین نوبت</title>`, viewport meta, `<meta name="description">` (fa), static OG tags (site name, generic description, theme-color `#050705`), preload for the two font files.
6. `.env.example` + `.env`:
   ```
   VITE_API_BASE_URL=http://localhost:3000/api/v1
   VITE_UPLOADS_BASE_URL=http://localhost:3000
   ```
   Read them via a tiny `src/lib/env.ts` that throws at startup if missing.
7. Add `clients/.gitignore` (node_modules, dist, .env).
8. Install allowed deps only: `yarn add react react-dom wouter` + the dev list from §2.

**Acceptance criteria**
- `yarn dev` serves a blank RTL page on :5173; `yarn build` succeeds; `yarn lint` passes.
- `package.json` dependencies contain exactly `react`, `react-dom`, `wouter`.

---

## Phase 1 — Design system foundation

**Objective:** the visual language of `html/provider-profile.html` reproduced as tokens + primitives, so every later phase composes instead of styling ad hoc.

**Tasks**
1. `src/styles/theme.css`: Tailwind v4 `@import "tailwindcss";` + `@theme` block defining every token from **Appendix B** (colors, radii, ease, font). Add the two `@font-face` rules for self-hosted Vazirmatn (download 400 & 700 woff2 from the Vazirmatn release into `src/assets/fonts/`), `font-display: swap`.
2. Base styles: body background `--color-bg` with the fixed radial-gradient glow overlay (`body::before` from the mockup), text color, `line-height: 1.55`, `font-variant-numeric: tabular-nums` utility.
3. `components/Card.tsx`: the glass recipe (layered gradient + `--color-card-fill`, `backdrop-blur`, 1px `--color-card-border`, `--radius-lg`, inset highlight + soft contact shadow) and the `rise` entrance animation with staggered `animation-delay` prop. Include the mockup's uppercase letter-spaced `<h2>` style as a `CardTitle` export.
4. `components/Button.tsx`: `primary` (accent bg, `--color-accent-ink` text, hover lift, active scale, disabled 40% opacity) and `ghost` (transparent, hairline border) variants, exactly per mockup.
5. `components/Checkbox.tsx`: visually-hidden native input + styled box with scaling ✓, accent when checked, `focus-visible` ring — port of `.svc-native`/`.svc-check`.
6. `components/Sheet.tsx`: bottom sheet (mobile-first modal): fixed bottom, glass background, safe-area padding, focus trap, Escape/backdrop close, `role="dialog"` `aria-modal`.
7. `components/Skeleton.tsx`, `Spinner.tsx`, `Toast.tsx` (single toast at a time, bottom-anchored above the reserve bar), `ErrorState.tsx`, `EmptyState.tsx` — same glass language.
8. Global `@media (prefers-reduced-motion: reduce)` kill-switch for all transitions/animations (as in the mockup).
9. RTL rule: use only logical properties/utilities (`ps-*`, `pe-*`, `ms-*`, `me-*`, `text-start/end`) — never `left/right` paddings/margins in components.

**Acceptance criteria**
- A temporary dev-only gallery route renders all primitives; side-by-side with `html/provider-profile.html` in the browser they are visually indistinguishable (colors, radii, borders, hover/active/focus states).
- Persian text renders in Vazirmatn with no FOIT; `yarn build` CSS ≤ 15 KB gzip.

---

## Phase 2 — API layer & types

**Objective:** a fully-typed, React-free API client mirroring Appendix A, with auth token handling and uniform error semantics. No UI in this phase.

**Tasks**
1. `api/errors.ts`: `ErrorCode` string-literal union (Appendix A.7), `ApiError extends Error { code: ErrorCode | string; status: number; details?: string[] }`.
2. `api/types.ts`: every request/response interface from Appendix A, named exactly as there (`PublicProviderResponse`, `DayAvailabilityResponse`, `CreateReservationResponse`, …).
3. `auth/tokenStore.ts`: module-scoped `accessToken` (memory only); `refreshToken` persisted in `localStorage` key `vaghty.rt`; `set/get/clear` helpers. Document the XSS trade-off in a comment.
4. `api/http.ts`: `request<T>(path, { method, body, auth })` →
   - prefixes `VITE_API_BASE_URL`, sets `content-type: application/json` and `x-lang: fa`;
   - injects `Authorization: Bearer` when `auth: true`;
   - `204` → `undefined`; non-2xx → parse `{ error: { code, message, details } }` and throw `ApiError` (fallback code `UNKNOWN` on unparseable bodies / network failures);
   - on `401` with `auth: true`: run a **single-flight** refresh (`POST /auth/refresh` with the stored refresh token; concurrent 401s share one promise), store rotated tokens, retry the original request **once**; if refresh fails, clear tokens and rethrow — the session context (Phase 3) reacts.
5. Per-module functions (signatures, paths, DTOs per Appendix A): `api/auth.ts`, `api/public.ts`, `api/clients.ts`, `api/reservations.ts`, `api/payments.ts`.
6. `lib/format.ts`:
   - `formatToman(rial: number): string` — `Intl.NumberFormat('fa-IR').format(Math.floor(rial / 10)) + ' تومان'` (**the only place ÷10 exists**);
   - `formatDuration(min: number): string` — `«۴۵ دقیقه»`;
   - `faDigits(s: string | number): string`;
   - `formatPhone(e164: string): string` — `+989…` → `۰۹…` display form.
7. `lib/time.ts` (pure, unit-tested; semantics per Appendix A.8):
   - `tehranDateOf(d: Date): string` — Gregorian `YYYY-MM-DD` of an instant in Tehran (`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' })`);
   - `tehranDayStart(date: string): Date` — `new Date(date + 'T00:00:00+03:30')` (Iran has no DST since 2022);
   - `addDays(date: string, n: number): string`;
   - `jalaliDayLabel(date: string): string` — e.g. `«امروز · ۲۳ تیر»` / `«فردا · …»` / `«سه‌شنبه · ۲۵ تیر»` via `Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', weekday, day, month })`;
   - `tehranTimeLabel(d: Date): string` — `HH:mm` in fa digits, Tehran zone.
8. `lib/strings.ts`: start the fa copy catalog (auth, errors, common actions). Every later phase adds its keys here — components never contain literal copy.

**Acceptance criteria**
- `yarn test` passes unit tests for `format.ts` and `time.ts` (Toman division, fa digits, Jalali labels around month boundaries, `tehranDateOf` across midnight UTC vs Tehran).
- With the backend running: a scratch script (or vitest integration tag) can `requestOtp` → (code from backend logs/mock) → `verifyOtp` → `getMe` → tokens rotate on refresh. Type-checks with `strict` and no `any`.

---

## Phase 3 — Auth & session

**Objective:** working OTP login as both a standalone page and a reusable mid-booking sheet.

**Tasks**
1. `auth/session.tsx`: `SessionProvider` holding `{ status: 'anonymous' | 'authenticated' | 'restoring', client?: ClientResponse }`.
   - On boot: if a refresh token exists → `refresh()` → `getMe()` → authenticated; else anonymous. Render children immediately (`restoring` only gates auth-dependent UI, never the provider page).
   - `login(tokens)` (post-verify): store tokens, fetch `getMe`.
   - `logout()`: `POST /auth/logout` (ignore failures), clear tokens, → anonymous.
   - Subscribe to the `http.ts` "refresh failed" signal → force anonymous.
2. `features/auth/useOtpFlow.ts`: state machine `phone → code → done`; calls `requestOtp({ phone, role: 'client' })`; resend countdown from `expiresInSeconds` (default 120); maps `ApiError` codes to `strings.ts` messages (`OTP_INVALID`, `OTP_EXPIRED`, `OTP_MAX_ATTEMPTS`, `OTP_RATE_LIMITED` — show retry-later state on rate limit).
3. `PhoneStep.tsx`: single tel input (`inputMode="tel"`, `dir="ltr"` field inside RTL layout), accepts `09…`/`+98…`/Persian digits (backend normalizes; do a light client-side sanity check `strings.ts`-messaged), primary button «دریافت کد».
4. `CodeStep.tsx`: 5-digit one-time-code input (`autocomplete="one-time-code"`, `inputMode="numeric"`), auto-submit on 5th digit, resend link with countdown, edit-phone link.
5. `LoginPage.tsx` (`/login`): the two steps in a centered Card; on success redirect to `?next=` param or `/profile`. If already authenticated, redirect away.
6. `booking/OtpSheet.tsx`: same `useOtpFlow` inside a `Sheet`, used by Phase 5; `onSuccess` callback instead of redirect.

**Acceptance criteria**
- Full manual flow against the local backend (OTP code readable from backend dev logs): login at `/login`, session survives a hard reload (refresh-token restore), logout works, wrong/expired/rate-limited codes show correct Persian errors.
- An expired access token (wait >15 min or set short TTL in backend `.env`) transparently refresh-retries exactly once.

---

## Phase 4 — Provider booking page `/{username}` (the core deliverable)

**Objective:** pixel-faithful implementation of `html/provider-profile.html`, wired to real data. Match the mockup zone-for-zone: identity card, services checklist, day nav + jump, 48-row hour grid with the five states, legend, sticky reserve bar.

**Tasks**

*Data & math first (pure, tested):*
1. `slotMath.ts` — pure functions, no React, no fetch:
   - `buildDayRows(availability: DayAvailabilityResponse, date: string): HourRow[]` → 48 rows (30-min steps over the Tehran day). Row time range: `[tehranDayStart(date) + i·30 min, +30 min)`. State precedence per row: `reserved` if it overlaps any `busy` interval; `free` if the row start lies inside a `free` interval; else `inactive` (covers closed hours, exceptions, past/lead-time — the API already subtracts those from `free`).
   - `findFit(rows, freeIntervals, fromIndex, durationMin): number | null` — first index `i ≥ fromIndex` whose row is `free` **and** `[rowStart(i), rowStart(i) + durationMin]` fits entirely inside a single `free` interval (validity is checked against the *actual* intervals, not row states).
   - `selectionRowSpan(durationMin): number` — `Math.max(1, Math.ceil(durationMin / 30))` (visual highlight only).
   - Unit tests (Vitest): busy-overlap edges, free interval starting mid-row, selection spilling past a free interval into a busy one (must reject), full-day exception (`free: []`), Tehran/UTC boundary rows at 00:00/00:30 (+03:30 offset).
2. `useAvailability.ts`: fetch per `(username, date)`; expose `{ data, error, refetch }`; poll every **20 s** via `lib/usePolling.ts` (pause when `document.hidden`, immediate refetch on `visibilitychange`→visible and on `window` focus); abort in-flight request on day change (`AbortController`).

*UI (compose Phase 1 primitives; copy the mockup's exact classes/spacings into Tailwind utilities):*
3. `ProviderPage.tsx`: wouter route `/:username` (register **after** all fixed routes). Load `getProvider(username)`; 404 → friendly «چنین صفحه‌ای پیدا نشد» ErrorState. Skeleton mirrors final layout (no CLS). Desktop ≥960px: two-column grid (`profile+services | calendar`) exactly as the mockup; mobile: single column.
4. `ProfileCard.tsx`: avatar (first photo, else initials on the accent gradient disc), `displayName`, category (fa label map: `barber → آرایشگر مردانه`, `makeup_artist → میکاپ‌آرتیست`, `tattoo_artist → تتوآرتیست`, `other → متخصص`), address, bio, portfolio strip (square thumbnails, `VITE_UPLOADS_BASE_URL + photo.url`, `loading="lazy"`, sorted by `sortOrder`, max ~3 visible like the mockup). **No phone number here.**
5. `ServicePicker.tsx`: checkbox rows — name, `formatDuration(durationMin)`, `formatToman(priceRial)` — plus the running total row («۲ خدمت انتخاب شده» / «۴۵ دقیقه · ۳۷۰٬۰۰۰ تومان»). Selection state lifts to `ProviderPage`. *(The public API exposes no `is_full_price` field yet, so the yellow «فقط مبلغ ورودی» tag from the mockup is omitted — Appendix C.)*
6. `DayNav.tsx`: prev/next round buttons + centered `jalaliDayLabel(date)`. Range: today … today+`MAX_BOOKING_HORIZON_DAYS` (60); disable at bounds. Buttons `aria-label` from strings.
7. Jump button (in `DayNav` zone, full-width primary): label «برو به اولین زمان آزاد» or «برو به اولین ${formatDuration(total)} آزاد» when services are selected (mirrors mockup's adaptive label). On click: `getNextAvailable(username, totalDurationMin || 30)` → if `startTime` is null, toast «زمان آزادی پیدا نشد»; else navigate to `tehranDateOf(startTime)` and after availability loads, select via `findFit` from that row (fallback: first fit in the day; if none, advance up to 7 days locally).
8. `HourGrid.tsx`: scrollable panel (max-height per mockup) with top/bottom fade overlays; 48 rows; thin hairline dividers each half hour, thicker `--color-card-border` divider on each full hour (`data-time$=":00"`); time labels in fa digits. Row rendering per state: `free` → `<button>` with hover «برای انتخاب بزنید» hint; `reserved` → red label «رزرو شده»; `inactive` → hatched muted «بسته»; selection → green wash rows, first row «${duration} دقیقه شما», continuation rows «↳ ادامه». Auto-scroll to the first non-inactive row on load/day change. Clicking a selected row deselects.
9. Selection state in `ProviderPage`: `{ date, rowIndex } | null`; cleared on day change and on services change **if** the new duration no longer fits (`findFit` re-check from the same row, else clear + toast).
10. `Legend.tsx`: the five swatches (آزاد / در انتظار پرداخت / رزروشده / انتخاب شما / بسته).
11. `ReserveBar.tsx`: fixed bottom glass bar (safe-area inset, content column gets matching bottom padding): meta line («انتخاب: ۰۹:۰۰» / «زمانی انتخاب نشده»), total line, primary button — disabled until services + slot chosen; label «انتخاب خدمت و زمان» → «انتخاب زمان» → «رزرو ۰۹:۰۰». Wire `onReserve` to Phase 5.
12. On availability refetch: recompute rows; if the selected slot is no longer valid → clear selection + toast «این زمان همین الان گرفته شد».

**Acceptance criteria**
- With the seeded backend provider: page at `/{username}` is visually equivalent to `html/provider-profile.html` (mobile 390px and desktop 1080px), fully RTL/Persian, Jalali day labels, Toman prices.
- Slot-math unit tests pass, including the interval-vs-grid edge cases.
- Booking a slot from a second browser makes the first browser's grid show it red within ≤20 s (polling) without any user action.
- Unknown username → 404 state; pending/suspended provider behaves identically (backend already hides them).
- Bundle check: provider route JS ≤ 85 KB gzip.

---

## Phase 5 — Booking & payment flow

**Objective:** from «رزرو» tap to confirmed reservation with contact info, through the backend's hold → confirm → gateway → redirect pipeline.

**Flow (the backend requires an authenticated client to create a hold, so login comes FIRST):**

```
[Reserve tap] → authenticated? ──no──► OtpSheet (Phase 3) ──success──┐
      │ yes                                                          │
      ▼                                                              ▼
POST /reservations { providerUsername, serviceIds, startTime(UTC ISO) }
      │ 201 { id, expiresAt, totalPriceRial, totalDurationMin }
      ▼
HoldSheet: summary + mm:ss countdown to expiresAt
      │ «پرداخت» → POST /reservations/:id/confirm → { redirectUrl }
      │ save pendingReservation(id) to localStorage
      ▼
window.location.assign(redirectUrl)   (Zarinpal / mock gateway)
      ▼
backend verifies & 302-redirects browser to:
  /payment/success            → confirmed
  /payment/success?status=pending → verifying, poll
  /payment/failure            → failed/cancelled
```

**Tasks**
1. `booking/pendingReservation.ts`: `save(id)` / `take(): string | null` on localStorage key `vaghty.pendingReservation` (cleared on read).
2. Reserve handler in `ProviderPage`: if anonymous → open `OtpSheet`, then continue automatically. `createHold({ providerUsername, serviceIds, startTime: rowStartUTC.toISOString() })`.
   - `SLOT_UNAVAILABLE` (409) → toast «این زمان دیگر آزاد نیست», clear selection, `refetch()` immediately.
   - `SERVICE_NOT_AVAILABLE` → toast + refetch provider (service list changed).
3. `HoldSheet.tsx`: reservation summary (services, day+time in Jalali/fa, total in Toman), live `mm:ss` countdown computed from server `expiresAt` vs `Date.now()`; warning color under 2 min; on 0 → «مهلت پرداخت تمام شد» + close+refetch. Buttons: «پرداخت» (primary) and «انصراف» (ghost → `DELETE /reservations/:id`, ignore `INVALID_STATE_TRANSITION`, close, refetch). While the sheet is open the grid renders the held rows in the **yellow held state** (own hold).
4. Confirm handler: `confirmReservation(id)` → save pending id → `location.assign(redirectUrl)`. `HOLD_EXPIRED` → expired UI as above.
5. `PaymentSuccessPage.tsx` (`/payment/success`): read pending id. No id → generic success + link to `/profile`. With id → `getReservationDetail(id)`:
   - `status === 'confirmed'` → success Card: «رزرو قطعی شد», reservation summary, **provider phone** (`providerPhone`, tel: link) per contact-exchange rule, CTA «مشاهده رزروها» → `/profile`.
   - `?status=pending` or detail still `held` → «در حال تأیید پرداخت…» spinner; poll detail every 3 s up to ~45 s; then confirmed → success, else → guidance to check `/profile` later.
6. `PaymentFailurePage.tsx`: «پرداخت انجام نشد» + note the money was not taken / hold will lapse; CTA back to the provider page (keep last username in memory or fall back to `/`).
7. Both payment pages are lazy chunks and handle direct/deep loads (session restore may still be `restoring` — wait for it before fetching detail).

**Acceptance criteria**
- End-to-end with backend `PAYMENT_PROVIDER=mock`: full flow lands on success page showing the provider's real phone; the slot turns red for other viewers; reservation appears in history (Phase 6).
- Second browser holding the same slot first → clean `SLOT_UNAVAILABLE` toast, never a broken state.
- Letting the countdown hit 0 → expired UI; grid slot returns to free after refetch (backend auto-release).
- Refreshing `/payment/success` mid-poll doesn't crash (pending id already consumed → generic success).

---

## Phase 6 — Client profile & reservations history `/profile`

**Objective:** account page per `docs/clients.txt`: editable name, read-only phone, logout, and a reservations-history tab. (No wallet — locked decision #1.)

**Tasks**
1. `ProfilePage.tsx`: auth-guarded (anonymous → redirect `/login?next=/profile`). Two tabs (simple state, not routes): «حساب» / «رزروها».
2. Account tab: `NameEditor.tsx` — name display + inline edit → `PATCH /clients/me { name }` (optimistic, rollback on error); phone shown via `formatPhone` with «قابل تغییر نیست» hint; «خروج از حساب» ghost button → `logout()` → `/`.
3. Reservations tab: `ReservationList.tsx` — `GET /clients/me/reservations` paginated (`limit=20`, «موارد بیشتر» button appends next page); `EmptyState` when none.
4. `ReservationItem.tsx`: provider `displayName` + `providerUsername` link, Jalali date + time range (Tehran), `totalDurationMin`, `formatToman(totalPriceRial)`, `providerAddress`, `providerPhone` as tel: link when present (backend includes it only for confirmed/completed/no-show statuses), `StatusChip`.
5. `StatusChip.tsx` — fa label + color per status: `held` «در انتظار پرداخت» (held-yellow) · `confirmed` «قطعی» (accent) · `completed` «انجام شده» (soft) · `cancelled_client` «لغو توسط شما» / `cancelled_provider` «لغو توسط ارائه‌دهنده» (faint) · `no_show_client` «عدم مراجعه» (reserved-red) · `no_show_provider` «عدم حضور ارائه‌دهنده» (reserved-red).
6. Row actions (confirm-dialog via `Sheet` before each):
   - `confirmed` → «لغو رزرو» → `POST /reservations/:id/cancel`; `CANCEL_WINDOW_CLOSED` → show backend's localized message (window is 180 min, server-enforced).
   - `confirmed` (past start time) → «گزارش عدم حضور ارائه‌دهنده» → `POST /:id/report-provider-no-show`.
   - `no_show_client` → «اعتراض» → `POST /:id/dispute { reason }` (textarea, 10–1000 chars).
   - After any action: refetch page 1.

**Acceptance criteria**
- Name edit persists across reload; phone immutable; logout returns to landing in anonymous state.
- History shows the Phase 5 reservation with correct status/labels; cancel within window works and status flips; cancel after window shows the backend's Persian error; pagination works with >20 seeded reservations.

---

## Phase 7 — Landing page `/`

**Objective:** lightweight Persian intro page per `docs/clients.txt`: complete product information, single client login path, session-aware header.

**Tasks**
1. `LandingPage.tsx` (lazy): header with wordmark «وقتی» + auth slot: anonymous → «ورود» primary button → `/login`; authenticated → «حساب من» (name or phone) → `/profile`. (Session-aware per clients.txt.)
2. Hero: the one-liner recast in fa (link رزرو شخصی، تقویم زنده، پرداخت آنلاین، بدون تلفن و منشی) + primary CTA «ورود با شماره موبایل».
3. «چطور کار می‌کند» — 3 steps mirroring the mockup's zone-7 strip (📱 انتخاب خدمت و زمان → 💳 پرداخت آنلاین → ☎ دریافت اطلاعات تماس), built with Cards.
4. Short feature grid (upfront payment & slot protection · live timetable · cancellation rules summary · SMS notifications) — static content, from `strings.ts`.
5. Footer: minimal (name + placeholder links). No images beyond inline SVG; near-zero JS beyond the session check.

**Acceptance criteria**
- Renders correctly logged-in and logged-out; visual language matches the design system; landing chunk ≤ 10 KB gzip; Lighthouse mobile ≥ 95 for `/`.

---

## Phase 8 — Hardening & polish

**Objective:** production-quality behavior in every state, and the performance budget verified.

**Tasks**
1. **Accessibility pass:** every interactive element keyboard-reachable with visible `focus-visible` ring; grid rows are real `<button>`s with `aria-label` («۰۹:۰۰، آزاد» etc.); state never conveyed by color alone (labels inside slots, as mockup); Sheet focus trap + `Escape`; `aria-live="polite"` on toast and countdown; contrast check on faint text tokens (bump `--color-text-faint` if < 4.5:1 where it carries information).
2. **Error/empty/loading states audit:** every fetch has skeleton + ErrorState with «تلاش دوباره»; global wouter `NotFound`; offline/`UNKNOWN` network error message; a top-level React error boundary with a reload prompt.
3. **Route splitting audit:** confirm lazy chunks for landing/login/profile/payment pages; provider page in the entry chunk; add `<link rel="preconnect">` to the API origin in `index.html`.
4. **Bundle audit:** `yarn build` — record gzip sizes in this file's Phase-8 checklist; verify budget (§3); inspect for accidental duplicate deps (`yarn why`).
5. **Mobile & RTL QA checklist (run on a real phone against LAN backend):** safe-area insets with the sticky bar; OTP autofill (`one-time-code`); tel: links; grid scroll momentum; sheet over keyboard; long provider names/bios ellipsis; Persian digit rendering everywhere (no Latin digits leaking from raw `Number.toString`).
6. **Lighthouse:** mobile run on `/` and `/{username}` (built preview, local backend) — Performance ≥ 90, A11y ≥ 95; fix regressions.

**Acceptance criteria:** all six items checked off with recorded numbers (bundle sizes, Lighthouse scores) appended to this file under "Phase 8 results".

---

## Phase 9 — Testing & release checklist

**Objective:** lock correctness of the pure logic and script the manual end-to-end.

**Tasks**
1. **Vitest suites** (target: the pure modules, not component snapshots):
   - `slotMath` (already from Phase 4 — extend with regression cases found during QA);
   - `format.ts` (Toman ÷10 incl. odd rials, fa digits, duration);
   - `time.ts` (Tehran date boundaries, Jalali labels, day-start instant);
   - `http.ts` error parsing + single-flight refresh (mock `fetch`: two parallel 401s → exactly one refresh call);
   - `useOtpFlow` state machine (happy path, wrong code, rate-limited).
2. **Manual E2E script** (documented in `clients/docs/e2e-checklist.md`): backend up (`docker-compose`, seeded approved provider, `PAYMENT_PROVIDER=mock`) → full booking happy path → second-browser concurrency race → hold expiry → cancel within/after window → dispute flow → logout/login persistence. Each row: steps, expected result, pass/fail.
3. Optional (non-blocking): Playwright happy-path spec, kept out of the default `yarn test` run.
4. Final sweep: `yarn lint && yarn test && yarn build` clean; `.env.example` accurate; README.md in `clients/` (setup, env, scripts, links to this roadmap).

**Acceptance criteria:** all suites green; e2e checklist executed with every row passing; MVP definition of done (§1) demonstrated end-to-end.

---

## Appendix A — Backend API contract (verified against `backend/src`)

Base URL: `VITE_API_BASE_URL` = `http://localhost:3000/api/v1`. All requests JSON; send `x-lang: fa` (error messages come back localized). Authenticated requests: `Authorization: Bearer <accessToken>`.

**Success responses are the raw DTOs below — there is NO `{ success, data }` wrapper.**
**Error responses (all endpoints):** `{ "error": { "code": string, "message": string, "details"?: string[] } }` — `details` only on `VALIDATION_ERROR`.

### A.1 Auth

| Endpoint | Body | Response |
| --- | --- | --- |
| `POST /auth/otp/request` | `{ phone: string, role: "client" }` | `{ expiresInSeconds: number }` (120) |
| `POST /auth/otp/verify` | `{ phone, role: "client", code: string }` | `{ accessToken, refreshToken, profileComplete: boolean, role: "client" }` |
| `POST /auth/refresh` | `{ refreshToken }` | `{ accessToken, refreshToken }` (rotated; reuse of an old token kills the whole family) |
| `POST /auth/logout` (auth) | `{ refreshToken }` | `204` |

Access token = JWT, ~15 min. Refresh token = opaque, ~30 days, body-only (no cookies). Phone input tolerant (`09…`, `+98…`, `98…`, `0098…`, Persian/Arabic digits) — normalized server-side to E.164 `+989XXXXXXXXX`. OTP: 5 digits, TTL 120 s, max 5 attempts; rate limits 5/phone/hour + 20/IP/hour → `OTP_RATE_LIMITED`.

### A.2 Public (no auth; 60 req/min/IP → `TOO_MANY_REQUESTS`)

`GET /public/providers/:username` → *(404 `PROVIDER_NOT_FOUND` unless approved)*
```ts
interface PublicProviderResponse {
  username: string;
  displayName: string;
  category: 'barber' | 'tattoo_artist' | 'makeup_artist' | 'other';
  bio: string | null;
  address: string | null;
  photos: { id: string; url: string; sortOrder: number }[]; // url RELATIVE, e.g. "/uploads/{id}/{uuid}.jpg" — prefix VITE_UPLOADS_BASE_URL
  services: { id: string; name: string; durationMin: number; priceRial: number }[]; // active only; NO is_full_price field
}
```

`GET /public/providers/:username/availability?date=YYYY-MM-DD` *(date = Tehran-local calendar day; outside horizon → `DATE_OUT_OF_RANGE`)*
```ts
interface DayAvailabilityResponse {
  date: string;                              // echo
  open: { start: string; end: string }[];    // ISO-8601 UTC instants — the working window(s)
  busy: { start: string; end: string }[];    // held + confirmed merged (+buffer), clipped to open
  free: { start: string; end: string }[];    // open − busy − lead-time(60min); [] beyond horizon(60d)
}
```
**Intervals, not slots** — the frontend slices them into the 30-min grid (`slotMath.ts`). `busy` does NOT distinguish held vs confirmed. Never cached server-side; polling-friendly.

`GET /public/providers/:username/next-available?durationMin=N` (5–480) → `{ startTime: string | null }` (ISO UTC; searches across days within the horizon).

### A.3 Client account (auth, role client — provider/admin tokens get 403)

| Endpoint | Body/Query | Response |
| --- | --- | --- |
| `GET /clients/me` | — | `{ id, phone, name: string \| null, preferredLang: 'en'\|'fa', createdAt }` |
| `PATCH /clients/me` | `{ name?: string /*≤120*/, preferredLang?: 'en'\|'fa' }` | same as GET |
| `GET /clients/me/reservations` | `?page=1&limit=20&status=<ReservationStatus>` | `{ items: ClientReservationItem[], total, page, limit }` |

```ts
interface ClientReservationItem {
  id: string; status: ReservationStatus;
  startTime: string; endTime: string;            // ISO UTC
  totalPriceRial: number; totalDurationMin: number;
  providerDisplayName: string; providerUsername: string;
  providerAddress: string | null;
  providerPhone?: string;  // ONLY when status ∈ {confirmed, completed, no_show_client, no_show_provider}
}
type ReservationStatus = 'held'|'confirmed'|'completed'|'no_show_client'|'no_show_provider'|'cancelled_client'|'cancelled_provider';
```

### A.4 Reservations (auth; role client unless noted; ownership enforced)

| Endpoint | Body | Response / notes |
| --- | --- | --- |
| `POST /reservations` | `{ providerUsername, serviceIds: string[] /*1–10 uuid*/, startTime: string /*ISO*/ }` | `201 { id, status: 'held', expiresAt: string \| null, totalPriceRial, totalDurationMin }` — hold TTL 600 s; errors: `SLOT_UNAVAILABLE`, `SERVICE_NOT_AVAILABLE`, `PROVIDER_NOT_FOUND` |
| `GET /reservations/:id` | — | `ReservationDetailResponse` (below) |
| `POST /reservations/:id/confirm` | — | `{ redirectUrl: string }` (gateway checkout); `HOLD_EXPIRED` if lapsed. Does not itself confirm — verified payment does |
| `DELETE /reservations/:id` | — | `204`; releases a still-`held` reservation; else `INVALID_STATE_TRANSITION` |
| `POST /reservations/:id/cancel` | — | `200`; client allowed only ≥180 min before start (`CANCEL_WINDOW_CLOSED`) |
| `POST /reservations/:id/reschedule` | `{ newStartTime }` | detail response *(endpoint exists; UI deferred — Appendix C)* |
| `POST /reservations/:id/dispute` | `{ reason: string /*10–1000*/ }` | dispute object; only when status `no_show_client` |
| `POST /reservations/:id/report-provider-no-show` | — | `200` |

```ts
interface ReservationDetailResponse {
  id: string; status: ReservationStatus;
  startTime: string; endTime: string;
  totalPriceRial: number; totalDurationMin: number;
  providerId: string; providerDisplayName: string; providerUsername: string;
  providerAddress: string | null; providerPhone?: string;   // from 'confirmed' onward
  clientId: string; clientName: string | null; clientPhone?: string;
  lineItems: { serviceId: string; name: string; durationMin: number; priceRial: number }[];
}
```

### A.5 Payments

- The gateway redirect/callback is **backend-handled**: `GET|POST /payments/callback/zarinpal` verifies server-to-server, then **302-redirects the browser** to `FRONTEND_PAYMENT_SUCCESS_URL` (`http://localhost:5173/payment/success`, possibly with `?status=pending` on transient verify failure) or `FRONTEND_PAYMENT_FAILURE_URL` (`/payment/failure`). The frontend never talks to Zarinpal directly and never gets the reservation id from the redirect — hence the localStorage handoff (Phase 5).
- `GET /payments/:id` (auth) → `{ id, reservationId, gateway, amountRial, status: 'pending'|'succeeded'|'failed'|'refunded', gatewayReference, gatewayVerificationRef, verifiedAt, createdAt }`.
- Dev default is `PAYMENT_PROVIDER=mock`; Zarinpal sandbox needs merchant id + public `PUBLIC_BASE_URL` (see `backend/docs/zarinpal-sandbox.md`).

### A.6 Backend config values the frontend relies on

| Constant | Value | Frontend use |
| --- | --- | --- |
| Hold TTL | 600 s | countdown from server `expiresAt` |
| Min lead time | 60 min | already subtracted from `free` — nothing to enforce client-side |
| Booking horizon | 60 days | DayNav bounds; beyond it `free: []` / `DATE_OUT_OF_RANGE` |
| Client cancel window | 180 min | show error from server; optionally pre-disable the button |
| OTP | 5 digits, 120 s, 5 attempts | code input length, resend countdown |
| Public throttle | 60/min/IP | keep polling at 20 s |

### A.7 Error codes to handle explicitly

`VALIDATION_ERROR` (show `details[]`), `OTP_INVALID`, `OTP_EXPIRED`, `OTP_MAX_ATTEMPTS`, `OTP_RATE_LIMITED`, `REFRESH_TOKEN_INVALID` (→ force logout), `PROVIDER_NOT_FOUND` (→ 404 state), `DATE_OUT_OF_RANGE`, `SLOT_UNAVAILABLE` (→ toast + clear selection + refetch), `SERVICE_NOT_AVAILABLE`, `HOLD_EXPIRED`, `INVALID_STATE_TRANSITION`, `CANCEL_WINDOW_CLOSED`, `FORBIDDEN`, `NOT_FOUND`, `TOO_MANY_REQUESTS`. Anything else: show `error.message` (already Persian) or the generic fallback string.

### A.8 Time semantics (critical — get this right once in `lib/time.ts`)

- All API instants are **ISO-8601 UTC**. All calendar-day strings are **Gregorian `YYYY-MM-DD` in Tehran local time**.
- Iran is fixed **UTC+03:30, no DST** (abolished 2022) → `tehranDayStart(date) = new Date(date + 'T00:00:00+03:30')` is exact.
- Convert UTC→Tehran only at the presentation edge (`Intl` with `timeZone: 'Asia/Tehran'`); **display** dates in Jalali (`fa-IR-u-ca-persian`), but **API `date` params stay Gregorian**.
- Reservation `startTime` sent to the API = the selected row's start instant as UTC ISO.

---

## Appendix B — Design tokens (superseded by `src/styles/theme.css`, indigo/neutral palette)

**This appendix documented the original dark-only mockup spec and had drifted out of
sync with the shipped implementation, which added a light theme and later replaced
the green accent with an indigo/violet one (see `docs/design-system.md`).
`src/styles/theme.css` is the live source of truth — treat the values below as a
snapshot of its light-theme (`:root`) tokens, not an independent spec.**

```css
--color-bg: #fafafb;             --color-bg-deep: #f1f2f4;
--color-card-fill: rgba(255,255,255,0.62);   /* glass fill */
--color-card-border: rgba(17,19,24,0.1);     /* glass border */
--color-hair: rgba(17,19,24,0.07);           /* hairline dividers */
--color-accent: #4f46e5;        --color-accent-hover: #4338ca;
--color-accent-ink: #ffffff;    --color-accent-wash: rgba(129,140,248,0.16);
--color-text: #111318;  --color-text-soft: #4b5563;  --color-text-faint: #6b7280;
--color-held: #8a5a0f;          --color-held-bg: rgba(224,179,65,0.22);
--color-reserved: #b03a30;      --color-reserved-bg: rgba(176,58,48,0.11);
--color-inactive-text: #6b7280; --color-inactive-bg: rgba(17,19,24,0.045);
--color-inactive-line: rgba(17,19,24,0.14);
--color-card-solid: #ffffff;    /* opaque escape hatch */
--radius-lg: 26px; --radius-md: 18px; --radius-sm: 12px;
--ease: cubic-bezier(0.2, 0.7, 0.3, 1);
--font-sans: "Vazirmatn", -apple-system, "Segoe UI", sans-serif;
```

Dark theme (`[data-theme='dark']`) inverts the same neutral ramp and reads the accent
from its lighter end (`--color-accent: #818cf8`, luminous enough to carry the glow
recipes below) — see `theme.css` for the exact block; not duplicated here to avoid a
second copy drifting out of sync again.

Recipes (current, per `theme.css`'s `.vg-surface`/`.vg-appbar`/etc. — see that file
for the authoritative CSS):
- **Glass card:** three stacked layers (top sheen, accent-tinted base pool, translucent card-fill) over `backdrop-filter: blur(26px) saturate(180%)`, 1px rim border, inset specular highlight + layered `--shadow-card`.
- **Page glow:** fixed `body::before` radial gradient using `--color-accent-wash` (indigo, low alpha) — accent only, no warm hue.
- **Entrance:** cards fade/rise 10px, 0.5 s `--ease`, staggered per-instance delay; disabled under reduced motion.
- **Inactive slot hatch:** `background-color: var(--color-inactive-bg); background-image: repeating-linear-gradient(135deg, var(--color-inactive-line) 0 1.5px, transparent 1.5px 6px);`
- **Slot state colors:** free = transparent (no fill at all) · held = held-bg/held text (amber) · reserved = reserved-bg/reserved text (red) · selected = accent-wash + 1px accent border + accent-strong text + `--glow-accent` · numbers always `tabular-nums`.
- **Type scale:** card titles 0.68rem uppercase tracked 0.12em faint; body 0.85–0.95rem; prices bold tabular; one typeface for both scripts.
- **Layout:** mobile single column, `gap 1.1rem`, page padding `clamp(1rem, 4vw, 2.5rem)`; ≥960px grid `380px 1fr` with areas `profile calendar / services calendar`; content max-width 1080px; sticky bottom bar with `env(safe-area-inset-bottom)`.

---

## Appendix C — Deferred (post-MVP) — do NOT build now

| Item | Blocked on | Notes |
| --- | --- | --- |
| Digital wallet (balance on /profile, refund-to-wallet flows) | Backend: no wallet entity/endpoints exist | clients.txt mentions it; product decided to defer |
| Public yellow "held" slots | Backend: availability must split `busy` into `held[]`/`reserved[]` | until then all busy = red; own hold already yellow |
| Live slot push (WebSocket/SSE) | Backend has none | polling (20 s) is the sanctioned mechanism |
| «فقط مبلغ ورودی» service tag | Backend: expose `isFullPrice` on public services DTO | tiny backend change; UI slot reserved in ServicePicker |
| Reschedule UI | endpoint exists (`POST /reservations/:id/reschedule`) | kept out of MVP for scope; add to ReservationItem actions later |
| SEO / rich link previews (SSR or prerender of `/{username}`) | infra decision post-launch | static OG tags only in MVP |
| English/LTR toggle | — | copy already centralized in `strings.ts`; add dictionary + `dir` switch |
| Reviews, reference photos, waitlist | product v1.1+ per `docs/info.md` | — |

## Appendix D — Conventions for coding agents (apply in every phase)

1. **TypeScript:** `strict`; no `any`, no non-null `!` without a comment justifying it; exhaustive `switch` over unions (`ReservationStatus`, row states) with `never` guard.
2. **Separation (SOLID):** pure logic in `lib/` and `features/*/logic|slotMath` — no React, no fetch, fully unit-testable. Components are presentational; route components orchestrate. `api/` is the only place `fetch` appears; `strings.ts` is the only place Persian copy appears; `formatToman` is the only place ÷10 appears; `time.ts` is the only place timezone math appears.
3. **Naming/structure:** feature folders own their components; shared primitives only in `components/`. One component per file. Props interfaces named `XxxProps`.
4. **State:** server data lives in fetch hooks (`useAvailability` pattern: `{ data, error, loading, refetch }` + `AbortController`); no global stores; context only for session.
5. **Styling:** Tailwind utilities referencing the `@theme` tokens; no hex colors or px radii inline in components; logical properties only (RTL); every interactive element has hover, active, `focus-visible`, and disabled treatments per the mockup.
6. **Errors:** every `ApiError` either handled by code (A.7 table) or surfaced via its localized `message`; never a silent catch; never an unhandled rejection.
7. **Performance:** no `useEffect` chains for derivable state; memoize the 48-row grid build per availability response; `loading="lazy"` on images; check the budget after each phase touching the main route.
8. **Commits (if committing):** one phase = one or more focused commits, message prefix `clients:`.
9. **Verification duty:** after each phase run `yarn lint && yarn test && yarn build` and the phase's acceptance criteria before declaring it done. Visual work is compared against `html/provider-profile.html` in a browser, not from memory.

---

## Phase 8 results

Hardening & polish executed against the Phase 0–7 build. `yarn lint` clean, `yarn test` **44/44 passing** (3 suites: `format`, `time`, `slotMath`), `yarn build` clean. Code changes below; the two browser-based verifications (Lighthouse, on-device mobile/RTL QA) are run manually by the owner — templates to fill are in §5 and §6 of this section.

### 1. Bundle audit (gzip, from `yarn build`) — all budgets PASS

| Asset | Raw | Gzip | Budget | Result |
| --- | --- | --- | --- | --- |
| Provider route JS = entry `index` + preloaded shared `Card` | 220.55 + 23.04 kB | **69.24 + 9.09 = 78.33 kB** | ≤ 85 kB | ✅ |
| CSS `index.css` (whole app) | 32.70 kB | **7.35 kB** | ≤ 15 kB | ✅ |
| Landing route chunk `LandingPage` | 2.78 kB | **1.02 kB** | ≤ 10 kB | ✅ |
| Fonts | 2 × woff2 (~100 kB) | — | ≤ 2 files, `swap` | ✅ |

- Provider route initial JS is the entry script plus the `Card` shared chunk (the built `index.html` `modulepreload`s it). Both together are within budget.
- **Dependency audit:** runtime `dependencies` is exactly `react`, `react-dom`, `wouter` — no creep.
- **Dev-only `Gallery` chunk removed from production** — the import is now behind a statically-false `import.meta.env.DEV` branch, so Rollup drops the chunk entirely (it no longer ships in `dist/`).

### 2. Accessibility pass (maps to Phase 8 task 1)

| Checklist item | Status | Where |
| --- | --- | --- |
| Interactive elements keyboard-reachable + `focus-visible` ring | ✅ | Primitives already covered; added rings to `CodeStep` edit/resend buttons and `ReservationItem` provider link + `tel:` link |
| Grid rows real `<button>`s with `aria-label` | ✅ | Free/selected rows are labeled buttons (existing); non-interactive held/reserved/inactive rows now `role="img"` + `aria-label` («۰۹:۰۰، رزرو شده») |
| State never conveyed by color alone | ✅ | In-slot Persian text labels (existing) + row aria-labels |
| Sheet focus trap + Escape + backdrop + `role="dialog"`/`aria-modal` | ✅ | Existing `components/Sheet.tsx` |
| `aria-live="polite"` on toast and countdown | ✅ | Toast existing; `HoldSheet` countdown → `role="timer"` + hidden `aria-live` milestone announcement (< 2 min) + `role="alert"` on expiry (avoids per-second SR spam) |
| Contrast on faint text tokens | ✅ | `--color-text-faint` `#56645b` (≈3.2:1) → `#78897f` (≈5.5:1 on `--color-bg`), still dimmer than `--color-text-soft` (≈7:1) |
| `<main>` landmark on provider page (cheap win) | ✅ | `ProviderPage` root `<div>` → `<main>` |

### 3. Error / empty / loading (Phase 8 task 2)

- **Top-level React error boundary added** — new `components/ErrorBoundary.tsx` (class component) wraps the app in `main.tsx`; an uncaught render error now shows a full-screen recovery card with a «بارگذاری دوباره» reload prompt instead of a blank page.
- **Network/offline message now surfaces** — added `NETWORK_ERROR` to the `ErrorCode` union; `http.ts` maps `fetch` failures to it; `strings.errors.NETWORK_ERROR` («ارتباط با اینترنت برقرار نشد…») is rendered automatically via `errorMessage(code)` at every call site. (Previously the offline copy was dead — call sites discarded `err.message`.)
- **Confirmed already-present:** global wouter `NotFound`; skeleton + `ErrorState`/«تلاش دوباره» + `EmptyState` on every fetch surface (`ProviderPage`, `ReservationList`, `PaymentSuccessPage`, `NameEditor`, `LoginPage`). No change made.

### 4. Route splitting (Phase 8 task 3)

- Confirmed lazy chunks for landing / login / profile / payment; provider page correctly in the entry chunk; `NotFound` present.
- **`preconnect`** to the API/uploads origin added to `index.html` (single origin in dev; comment notes to repoint for prod).

### 5. Mobile & RTL QA checklist — **run on a real phone against the LAN backend**

| # | Check | Expected | Pass/Fail |
| --- | --- | --- | --- |
| 1 | Sticky reserve bar + hold sheet with safe-area inset (notched phone) | Bar/sheet clear the home indicator; content not clipped | ☐ |
| 2 | OTP field autofill | `one-time-code` offers the SMS code; auto-submits at 5 digits | ☐ |
| 3 | `tel:` links (success page + profile reservation) | Tapping opens the dialer with the provider number | ☐ |
| 4 | Hour-grid scroll | Smooth momentum scroll; top/bottom fades render | ☐ |
| 5 | Sheet over on-screen keyboard (OTP/dispute) | Inputs stay visible above the keyboard | ☐ |
| 6 | Long provider name / bio | Ellipsis/wrap, no overflow or layout break | ☐ |
| 7 | Persian digits everywhere | No Latin digits leak (prices, times, countdown, counts) | ☐ |
| 8 | Error boundary | Force a render throw → recovery card + reload works | ☐ |
| 9 | Offline error | Stop backend → «ارتباط با اینترنت…» message shows with retry | ☐ |

### 6. Lighthouse (mobile, built `yarn preview` + local backend) — **to fill after run**

| Page | Performance (target) | Accessibility (target) | Notes |
| --- | --- | --- | --- |
| `/` (landing) | ____ (≥ 95) | ____ (≥ 95) | |
| `/{username}` (provider) | ____ (≥ 90) | ____ (≥ 95) | |

> Watch item flagged for the provider page: the above-the-fold avatar in `ProfileCard` uses `loading="lazy"`; if Lighthouse reports it as the LCP element, switch that one image to eager. Otherwise no action.

### Files changed

`src/components/ErrorBoundary.tsx` (new); `src/main.tsx`; `src/app/App.tsx`; `src/api/errors.ts`; `src/api/http.ts`; `src/lib/strings.ts`; `src/styles/theme.css`; `src/features/booking/HoldSheet.tsx`; `src/features/provider-profile/{HourGrid,ProviderPage}.tsx`; `src/features/auth/CodeStep.tsx`; `src/features/account/ReservationItem.tsx`; `index.html`.

---

## Phase 9 results

Testing & release executed. `yarn lint && yarn test && yarn build` is clean; the two
browser-based verifications (manual E2E, Lighthouse) are run by the owner — the deliverable here
is the runnable checklist, not driving it.

### 1. Vitest suites — **64/64 passing** (5 suites)

| Suite | File | Cases | Status |
| --- | --- | --- | --- |
| `format` | `src/lib/format.test.ts` | 17 | ✅ (added `toLatinDigits` block: +3) |
| `time` | `src/lib/time.test.ts` | 11 | ✅ (unchanged) |
| `slotMath` | `src/features/provider-profile/slotMath.test.ts` | 19 | ✅ (unchanged — already covers the interval-vs-grid edges; no QA regression surfaced to add) |
| `http` | `src/api/http.test.ts` | 11 | ✅ **new** |
| `useOtpFlow` | `src/features/auth/useOtpFlow.test.ts` | 6 | ✅ **new** |

- **`http.ts`** — error parsing (server code/message/details, `UNKNOWN` fallback on unparseable
  body, `NETWORK_ERROR`/status 0 on fetch failure), `204`→`undefined`, base-URL + `x-lang: fa`
  headers, Bearer attach/omit, and the **single-flight refresh**: two parallel 401s → asserted
  **exactly one** `/auth/refresh` call (+ 5 total fetches, rotated tokens stored), refresh-failure
  → tokens cleared + `onAuthFailure` fired + original 401 rethrown, no-refresh-token and
  non-auth-401 paths.
- **`useOtpFlow`** — happy path (phone→code→verified, Persian-digit normalization), invalid phone
  (no API call), wrong code (`OTP_INVALID`, stays on code step), rate-limited (`OTP_RATE_LIMITED`,
  stays on phone), `OTP_MAX_ATTEMPTS` reset-to-phone, and the resend countdown (fake timers).

### 2. Dependencies

- Added **dev-only** test deps (owner-approved, roadmap §2): `@testing-library/react`,
  `@testing-library/dom`, `jsdom`. The two DOM-needing suites opt in per-file via
  `// @vitest-environment jsdom`; the pure suites stay in the fast node env (no `vite.config.ts`
  change). Runtime `dependencies` remain exactly `react`, `react-dom`, `wouter` — **no bundle
  impact** (`yarn build` sizes unchanged from Phase 8: provider route JS 69.24 + 9.09 = 78.33 kB
  gzip, CSS 7.35 kB gzip — test files never enter the app graph).

### 3. Release artifacts

- `clients/docs/e2e-checklist.md` (**new**) — prerequisites + 10 scenario rows
  (Steps/Expected/Result): booking happy path, second-browser concurrency race, hold expiry,
  cancel within/after window, dispute, provider-no-show report, logout/login persistence,
  payment failure, polling propagation, unknown-username 404. Cross-references the Phase 8
  mobile/RTL + Lighthouse tables rather than duplicating them.
- `clients/README.md` (**new**) — setup, the `:5173` requirement, env vars, scripts table,
  architecture pointer + locked constraints, link back to this roadmap.
- `clients/.env.example` — verified accurate (matches `src/lib/env.ts`); no change.
- Playwright happy-path spec — intentionally **not** built (roadmap task 3 marks it optional).

### 4. Owner-run (pending)

- Execute `docs/e2e-checklist.md` against a seeded backend (`PAYMENT_PROVIDER=mock`) — every row
  passing.
- Lighthouse mobile per Phase 8 results §6; on-device mobile/RTL per §5.
- Confirm the MVP definition of done (§1) end-to-end.

### Files changed

`src/api/http.test.ts` (new); `src/features/auth/useOtpFlow.test.ts` (new);
`src/lib/format.test.ts`; `docs/e2e-checklist.md` (new); `README.md` (new); `package.json`
(+3 dev deps).
