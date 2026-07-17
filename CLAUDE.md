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
  `Intl` (Jalali, `Asia/Tehran`) — timezone math lives only in `src/lib/time.ts`.
- **Money:** API returns Rial. The `÷10` → Toman conversion happens only in
  `formatToman` (`src/lib/format.ts`) — never inline elsewhere.
- **`fetch` appears only in `src/api/`.**
- **Performance budget:** provider-route JS ≤ 85 KB gzip, CSS ≤ 15 KB gzip. Check the
  `yarn build` output after touching the main route.

## Structure (feature-first)

```
src/
├── api/        # React-free typed fetch client (http.ts, per-domain modules, types)
├── auth/       # SessionProvider + in-memory/localStorage token store
├── components/ # dumb, reusable glass-design primitives
├── features/   # provider-profile · booking · auth · account · landing
├── lib/        # strings.ts, format.ts, time.ts, usePolling.ts, env.ts
└── styles/     # theme.css (@theme tokens + Vazirmatn @font-face)
```

## Dev setup

- Backend must be running on `http://localhost:3000` (`cd ../backend && docker-compose up`).
- **Dev server must run on `:5173`** (`strictPort` in `vite.config.ts`) — the backend's
  payment callback redirects there by fixed URL; any other port breaks the payment flow.
- `.env`: `VITE_API_BASE_URL`, `VITE_UPLOADS_BASE_URL` (see `.env.example`).

## Scripts

`yarn dev` · `yarn build` (`tsc -b` + vite build) · `yarn preview` · `yarn lint` ·
`yarn format` · `yarn test` (Vitest, pure-logic unit suites). Manual E2E checklist:
`docs/e2e-checklist.md`.
