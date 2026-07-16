# Uranium — Clients App

The public, mobile-first booking frontend for **Uranium** (`uranium.com`). A client opens a
provider's link `uranium.com/{username}`, browses services and today's live timetable, picks a
slot, logs in via OTP, gets a 10-minute hold, pays, and manages reservations — entirely in
Persian, RTL.

Pure SPA (Vite static build). The NestJS backend (`../backend`) is complete and runs at
`http://localhost:3000`.

**Authoritative build plan:** [`docs/roadmap.md`](docs/roadmap.md) — phase-by-phase objectives,
the full backend API contract (Appendix A), design tokens (Appendix B), and the locked
decisions/conventions. Read it before changing anything.

## Prerequisites

- **Node** 20+ and **Yarn** (Berry — this repo pins Yarn 4 via `.yarnrc.yml`).
- The **backend running on `http://localhost:3000`** (`cd ../backend && docker-compose up`),
  with at least one seeded, approved provider.

## Setup

```bash
yarn install
cp .env.example .env   # if you don't already have one
yarn dev
```

- **The dev server must run on port `5173`** (`strictPort` is enforced in `vite.config.ts`).
  The backend's payment callback 302-redirects the browser to
  `http://localhost:5173/payment/{success,failure}`, so any other port breaks the payment flow.

## Environment

Two variables, both required (`src/lib/env.ts` throws at startup if either is missing). See
[`.env.example`](.env.example):

| Variable                | Dev value                      | Purpose                        |
| ----------------------- | ------------------------------ | ------------------------------ |
| `VITE_API_BASE_URL`     | `http://localhost:3000/api/v1` | Backend REST base              |
| `VITE_UPLOADS_BASE_URL` | `http://localhost:3000`        | Prefix for relative photo URLs |

## Scripts

| Script         | What it does                                                                         |
| -------------- | ------------------------------------------------------------------------------------ |
| `yarn dev`     | Vite dev server on `:5173`                                                           |
| `yarn build`   | `tsc -b` type-check + production build to `dist/`                                    |
| `yarn preview` | Serve the built `dist/` (used for Lighthouse runs)                                   |
| `yarn lint`    | ESLint (typescript-eslint type-checked + react-hooks)                                |
| `yarn format`  | Prettier write                                                                       |
| `yarn test`    | Vitest — pure-logic unit suites (`format`, `time`, `slotMath`, `http`, `useOtpFlow`) |

Manual end-to-end verification: [`docs/e2e-checklist.md`](docs/e2e-checklist.md).

## Architecture

Feature-first layout under `src/` (full tree + dependency rules in the roadmap §4):

```
src/
├── api/        # React-free typed fetch client (http.ts, per-domain modules, types)
├── auth/       # SessionProvider + in-memory/localStorage token store
├── components/ # dumb, reusable glass-design primitives
├── features/   # provider-profile · booking · auth · account · landing
├── lib/        # strings.ts (all fa copy), format.ts, time.ts, usePolling.ts, env.ts
└── styles/     # theme.css (@theme tokens + Vazirmatn @font-face)
```

**Locked constraints** (do not violate — see roadmap §2):

- **Allowed runtime dependencies: `react`, `react-dom`, `wouter` only.** No axios / date / state /
  i18n / component / icon libraries. Dev-only test deps (`vitest`, `@testing-library/react`,
  `jsdom`) never enter the production bundle.
- **Persian-only, RTL.** All UI copy lives in `src/lib/strings.ts`; dates/numbers via native
  `Intl` (Jalali, `Asia/Tehran`) — no i18n or date library.
- **Prices in Toman.** The API returns Rial; the `÷10` conversion happens **only** inside
  `formatToman` in `src/lib/format.ts`.
- **Timezone math** lives **only** in `src/lib/time.ts`; **`fetch`** appears **only** in `src/api/`.

**Performance budget** (roadmap §3): provider-route JS ≤ 85 KB gzip, CSS ≤ 15 KB gzip. Check
with `yarn build` output after any change to the main route.
