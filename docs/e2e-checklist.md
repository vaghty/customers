# Uranium Clients — Manual E2E Checklist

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
