# Customers app — full front-end redesign

**Status:** plan approved for execution · **Owner:** —  · **Written:** 2026-08-24
**Scope:** every client-facing screen in `customers/`, starting with `/`.
**Authority:** subordinate to `customers/CLAUDE.md` and `docs/roadmap.md`. Where this
document and those disagree, they win and this document is wrong.

---

## 0. One correction before anything is built

The brief calls `/` "the landing page." **It is not, and it must not become one.**
`CLAUDE.md` states the rule explicitly:

> `/` is the discovery feed, not a landing page. The marketing site is `inotex/landing/`
> and it addresses clients, providers and investors. A second marketing page inside the
> booking app is a duplicate that drifts, and it spends the app's most valuable route on
> copy the visitor has already read to get here.

This is not a conflict with the brief — it is a vocabulary fix. Everything actually asked
for (categories, top providers, work samples, rich horizontal + vertical rails, a premium
seamless feel) is *discovery*, not marketing. A hero with a value proposition and a
"how it works" strip is the one thing on the wishlist that would violate the rule, and it
is the one thing not in the brief. So: **we build a rich discovery home, and we do not
reintroduce a marketing page.** The hero becomes a *search* hero, which earns its space.

Two links the deleted landing page owned — sign-in and provider signup — must survive
this redesign. They stay, re-homed below the feed. Dropping them strands both.

---

## 1. Measured constraints — read this before writing a line

These were measured from the current `dist/`, not assumed. They are the reason this
redesign is an exercise in restraint rather than addition.

| Budget | Current | Ceiling | Headroom |
| --- | --- | --- | --- |
| CSS, whole app, gzip | **14.3 KB** | 15 KB (hard gate) | **0.7 KB** |
| Provider route JS = main + `ProviderPage`, gzip | 72.3 + 9.1 = **81.4 KB** | 85 KB (hard gate) | **3.6 KB** |
| `HomePage` chunk, gzip | 3.3 KB | — (lazy, not gated) | free |
| Runtime dependencies | `react`, `react-dom`, `wouter` | exactly those three | **zero** |

### What this means concretely

1. **CSS is the binding constraint of this entire project.** 0.7 KB of gzip headroom for a
   redesign of every screen is not enough, and pretending otherwise would blow a gate the
   repo treats as a build failure. Phase 1 is therefore a CSS *reclamation* pass, not a
   feature. Every phase after it re-measures. If a phase cannot fit, it stops and reports
   rather than raising the ceiling unilaterally — the ceiling is the owner's call.
2. **Nothing new may enter the main chunk.** Every component built for `/` must be
   imported only by `HomePage` and its children. A shared "nice card" hoisted into
   `components/` is imported by the shell and lands in the 3.6 KB the provider route has
   left. Rails, tiles, mock data — all of it lives under `features/home/`.
3. **No library solves any of this.** No carousel library, no intersection-observer
   library, no image library. Horizontal rails are CSS scroll-snap and one small hook.

---

## 2. What the home page is for

A discovery home in a marketplace has exactly one job: **turn a visitor with no specific
salon in mind into a visitor looking at one specific salon's page.** Everything on it is
justified by that or it is decoration.

Three arrival modes, and the page must serve all three without asking which:

| Arrival | Who | What they need first |
| --- | --- | --- |
| **Intent** — "I want a haircut Thursday" | knows the service, not the salon | category → filtered results |
| **Browse** — "show me something good" | no plan, killing time | curated rails, imagery, ratings |
| **Return** — "where was that place" | has booked before | search, recent, their bookings |

The current `/` serves only the first, and serves it as a flat paginated list. That list
is correct and is not thrown away — it becomes the **bottom** of the page, the fallback
for a visitor who scrolled past every rail without being convinced.

### The research position, stated plainly

Booking marketplaces that convert well (Booksy, Fresha, Treatwell, and the Dikidi
teardown in `docs/mvp/02-`) converge on the same five moves. We adopt them and reject the
rest:

**Adopt**
1. **Search first, above everything.** The single highest-intent control on the page.
2. **Categories as the second control**, visual and horizontally scrollable — they are
   the taxonomy, and the taxonomy is data that grows.
3. **Rails over grids for curation.** A horizontal rail says "here is a selection"; a
   grid says "here is everything." Curation is the premium signal.
4. **Work samples sell beauty services.** Nobody books a tattoo artist from a star
   rating. The portfolio image is the product, and it is currently buried on the
   provider profile where only people who already chose that provider ever see it.
5. **Price and rating on every card, always, or the card is not trustworthy.**

**Reject**
- Infinite scroll — it destroys the footer, and the footer holds sign-in and the
  install guide.
- Auto-advancing carousels — motion the user did not ask for, an accessibility problem,
  and they hide content behind a timer.
- A map view — the app does not yet ask for geolocation, and half a coordinate is a
  validation error. Deferred, not designed around.
- Story circles / social feed — this is a booking app, not a network.

---

## 3. Wireframe

Mobile-first, RTL. One column, `max-w-[980px]` centred from `md` up. Vertical scroll is
the page; horizontal scroll is inside rails. That is the "vertical and horizontal
scrolling" the brief asks for, and it is the standard pattern precisely because it lets
a page carry ten sections without ten screens of height.

```
┌─────────────────────────────────────────────┐
│ HEADER (existing, unchanged)                │
├─────────────────────────────────────────────┤
│                                             │
│  ╔═══════════════════════════════════════╗  │  ① SEARCH HERO
│  ║  نوبت بگیر، بی‌تماس، بی‌انتظار         ║  │     One line + search.
│  ║  ┌─────────────────────────────────┐  ║  │     No marketing copy.
│  ║  │ 🔍 نام سالن یا خدمت             │  ║  │     Ambient accent wash.
│  ║  └─────────────────────────────────┘  ║  │
│  ║  [ نزدیک من ] [ امروز ] [ ارزان‌تر ]   ║  │     quick-intent chips
│  ╚═══════════════════════════════════════╝  │
│                                             │
│  دسته‌ها                                     │  ② CATEGORY RAIL  ⇄
│  ┌────┐┌────┐┌────┐┌────┐┌────┐            │     Icon tile + name +
│  │ ✂️ ││ 💅 ││ 🎨 ││ 💄 ││ …  │  ⇄ scroll   │     count. Tap = filter.
│  └────┘└────┘└────┘└────┘└────┘            │
│                                             │
│  ┌───────────────────────────────────────┐  │  ③ FEATURED  ⇄
│  │  سالن‌های برگزیده        همه ›         │  │     Large 16:10 image
│  │  ┌───────────┐┌───────────┐┌────────  │  │     cards, snap-scroll.
│  │  │  [image]  ││  [image]  ││  [imag   │  │     The premium moment.
│  │  │  name ★4.8││  name ★4.9││  name    │  │
│  │  └───────────┘└───────────┘└────────  │  │
│  └───────────────────────────────────────┘  │
│                                             │
│  ┌───────────────────────────────────────┐  │  ④ TOP RATED  ⇄
│  │  محبوب‌ترین‌ها            همه ›         │  │     Compact rank cards.
│  │  ①┌────┐ ②┌────┐ ③┌────┐             │  │     sort=rating, live.
│  └───────────────────────────────────────┘  │
│                                             │
│  ┌───────────────────────────────────────┐  │  ⑤ SAMPLES / نمونه‌کارها ⇄
│  │  نمونه‌کارها                همه ›       │  │     Square portfolio
│  │  ▢ ▢ ▢ ▢ ▢ ▢  ⇄                       │  │     tiles → provider.
│  └───────────────────────────────────────┘  │     Beauty sells visually.
│                                             │
│  ┌───────────────────────────────────────┐  │  ⑥ TRUST STRIP
│  │ 🛡 ودیعهٔ تضمینی · ⏱ لغو شفاف · 💳 …    │  │     3 facts, one row.
│  └───────────────────────────────────────┘  │     Deposit needs explaining.
│                                             │
│  ┌───────────────────────────────────────┐  │  ⑦ NEW ON VAGHTY ⇄
│  │  تازه‌واردها               همه ›        │  │     sort=newest, live.
│  └───────────────────────────────────────┘  │     Supply-side fairness.
│                                             │
│  همهٔ سالن‌ها                                │  ⑧ FULL DIRECTORY ↓
│  [ همه ][ آرایشگاه ][ تتو ][ …]  filter     │     The existing feed,
│  ┌───────────────────────────────────────┐  │     vertical, paginated.
│  │ [img] name · city   ★4.8    از ۲۵۰ت   │  │     Where a browser who
│  ├───────────────────────────────────────┤  │     was not convinced by
│  │ [img] name · city   ★4.6    از ۱۸۰ت   │  │     any rail lands.
│  └───────────────────────────────────────┘  │
│              ‹ ۱ / ۴ ›                       │
│                                             │
│  ┌──────────────────┐┌──────────────────┐  │  ⑨ ACCOUNT + BUSINESS
│  │ رزروهای تو / ورود ││ صاحب کسب‌وکاری؟   │  │     Re-homed from the
│  └──────────────────┘└──────────────────┘  │     deleted landing page.
├─────────────────────────────────────────────┤
│ FOOTER · BOTTOM NAV (existing)              │
└─────────────────────────────────────────────┘
```

### Why this order

Search → categories → curation → directory is **narrowing funnel order**: the most
specific intent is served in the first 200 px, and each subsequent section serves a
progressively vaguer one. A visitor with a plan never scrolls; a visitor without one
scrolls and is fed increasingly broad prompts. Nobody is asked to scroll past content
they cannot use.

The trust strip (⑥) sits mid-page rather than at the top on purpose. Vaghty charges a
deposit up front, which is the single most common reason a first-time user abandons.
Explaining it before showing anything worth paying for is answering an objection the
visitor has not formed yet. It goes where the objection actually forms: after they have
seen salons and started to consider one.

### When a rail is empty

Every rail hides itself entirely when it has no items. A young marketplace will have
empty rails and a rail rendering an empty box with a heading reads as a broken app. The
full directory (⑧) never hides — it has its own designed empty state.

---

## 4. Data contract — what is real and what is mocked

The brief says "use mock data." Some of this is *already live*, and mocking it would be
throwing away working code. The honest split:

| # | Section | Endpoint | Status |
| --- | --- | --- | --- |
| ① | Search | `GET /public/search?q=` | ✅ **live** |
| ② | Categories | `GET /public/verticals` | ✅ **live** — no counts or imagery |
| ② | Category counts | — | 🟡 **mock** |
| ③ | Featured | — | 🟡 **mock** — needs an editorial/sponsored collection endpoint |
| ④ | Top rated | `GET /public/search?sort=rating` | ✅ **live** |
| ⑤ | Samples | — | 🔴 **mock** — no public cross-provider photo feed exists |
| ⑦ | New | `GET /public/search?sort=newest` | ✅ **live** |
| ⑧ | Directory | `GET /public/search` | ✅ **live** |
| — | Quick chips: نزدیک من | `?lat&lng` exists, app has no geo prompt | ⏸ **deferred, chip hidden** |

### The seam

Everything the home page needs goes through **one new module, `src/api/home.ts`**. It is
the only file that knows which rails are mocked. Each mocked function carries a
`TODO(api):` naming the endpoint that will replace it and the exact response shape
expected. Connecting the backend later is edits inside this one file — no component
changes, no type changes.

`fetch` still appears only in `src/api/`, so this respects the locked constraint.

Mock fixtures live in `src/api/home.mock.ts`, imported by `home.ts` behind
`USE_MOCK_HOME` (from `lib/env.ts`, `VITE_USE_MOCK_HOME`, default `true` until the
endpoints exist). When the flag is off the module is dropped by Rollup, so the fixtures
never reach a production bundle that does not want them.

**Mock data must be realistic Persian data.** Salon names, Tehran districts, real service
prices in Rial. Lorem-ipsum mock data makes a design look good and hides every layout bug
that real content causes — long names, missing photos, unrated providers.

### Three API endpoints this design asks the backend for

Written down now so they can be scheduled rather than discovered:

1. `GET /public/collections/:slug` — editorial + sponsored rails (③). Returns
   `SearchResultResponse[]` plus a title. Sponsored entries keep `sponsored: true` and
   the «تبلیغ» label rule applies unchanged.
2. `GET /public/showcase` — cross-provider portfolio feed (⑤). Returns
   `{ photoUrl, provider: SearchResultResponse }[]`. Public data only; it aggregates
   images already public on profiles.
3. `providerCount` added to `VerticalResponse` (②) — one integer, removes a mock.

---

## 5. Design system — what gets reused and what gets added

**Reused unchanged:** `vg-card`, `vg-surface`, `vg-btn`, `vg-chip`, `vg-tag`,
`vg-icon-plate`, `vg-eyebrow`, `vg-input`, `vg-stat`, `vg-num`, `vg-rise`, and every
`@theme` token. No new colour, radius, shadow or easing value is introduced — the brief
asks for the *same* palette and system, and the contrast rules
(`--accent-bright` is fill-and-stroke only, never text in light mode) hold everywhere.

**Added — as app-local recipes in `theme.css` under `@layer features`**, not in the
generated `system.css`. `system.css` is written into `providers/` too, and the providers
dashboard has no rails; putting them there would ship dead CSS to another app and fail
`lint:tokens` on a hand-edit.

| Recipe | Purpose | Est. gzip |
| --- | --- | --- |
| `.vg-rail` | scroll-snap track, hidden scrollbar, edge padding, RTL-correct | ~180 B |
| `.vg-rail__item` | snap-align child, flex-none, responsive width | ~90 B |
| `.vg-rail--fade` | mask-image edge fade so cut-off cards read as scrollable | ~110 B |
| `.vg-tile` | square media tile with hover lift — samples + categories | ~140 B |

~520 B gzip, against 700 B of headroom, **before** the Phase 1 reclamation. Tight but
real. Measured after every phase.

**Accessibility is not optional here.** Each rail is a labelled region with real focus
order; `prefers-reduced-motion` disables the lift and the smooth scroll; the edge fade is
decorative and never the only affordance (the heading carries a «همه ›» link that reaches
the same content without horizontal scrolling at all). A rail nobody can operate with a
keyboard is not premium, it is broken.

---

## 6. Implementation phases

Each phase ends with `yarn lint && yarn test && yarn build`, a re-measure of both gzip
budgets, and the acceptance criteria below. A phase that blows a budget stops and reports.

| # | Phase | Deliverable | Gate |
| --- | --- | --- | --- |
| **1** | CSS audit | ~~Reclaim ≥ 1 KB~~ — **audit done, nothing safely reclaimable.** See §6.1 | budget re-baselined |
| **2** | Rail primitives | `theme.css` recipes + `features/home/Rail.tsx` + `useRail` | CSS ≤ 14.5 KB |
| **3** | Data seam | `api/home.ts` + `home.mock.ts` + `env` flag + types | main JS unchanged |
| **4** | Section components | Hero, CategoryRail, FeaturedRail, TopRated, Samples, Trust, New | all in `HomePage` chunk |
| **5** | Assembly | New `HomePage.tsx`; directory feed preserved at ⑧ | provider route ≤ 85 KB |
| **6** | Polish | Reduced-motion, focus order, skeletons per rail, empty states | a11y pass |

### 6.1 Phase 1 result — the reclamation is not available

The audit ran before anything was built. The finding changes the plan, so it is
recorded rather than quietly worked around:

- **App-owned CSS is already lean.** Every rule in `theme.css`'s `@layer base` and
  `@layer components` is live. The only three selectors with no literal match
  (`.vg-glyph-a/b/c`) are constructed at runtime in `AmbientBackdrop.tsx`
  (`` `vg-glyph-${variant}` ``) and are *not* dead.
- **~2 KB raw of `system.css` is dead weight in this app** — `.vg-table`,
  `.vg-table-wrap`, `.vg-eyebrow` and `.vg-num` are referenced only by
  `src/dev/SystemGallery.tsx`, which is dropped from production JS while its CSS
  still ships. `.vg-select`, `.vg-stats` and `.vg-icon-plate` have no consumer at all.
- **It cannot be removed.** `system.css` is generated by `tools/ds-sync.mjs` into
  `customers/` and `providers/` and is *"identical in both apps, by construction"* —
  that sentence is the governance model, and `yarn lint:tokens --check` enforces it.
  The providers dashboard genuinely uses tables and stat grids. Subsetting the
  generator per app is a real option, but it overturns a stated invariant across two
  repositories and is **the owner's decision, not this redesign's.**

**Consequence:** the redesign proceeds against **0.7 KB of gzip headroom**, not the
1.7 KB the original plan assumed. Discipline replaces reclamation:

1. Reuse existing utilities; never introduce a new arbitrary value where a used one
   is within a hair (`text-[0.85rem]` already has 32 call sites — reuse it, do not
   add `text-[0.86rem]`).
2. Rail geometry goes in **one** recipe driven by CSS custom properties set inline,
   so five differently-sized rails emit one rule, not five.
3. Re-measure after every phase. If the gate goes red, stop and put the two real
   options to the owner — subset the DS generator, or raise the ceiling — rather
   than shipping a red gate or silently deleting a section.

### Acceptance criteria for the home page

- Every rail scrolls by touch, trackpad, and **keyboard** (arrow keys inside the rail,
  Tab to each card).
- Every rail hides itself when empty; the directory shows its designed empty state.
- No Latin digits anywhere — all counts, prices and ratings through `faDigits`.
- A provider with no photo, no rating and no services renders correctly in every rail.
- «تبلیغ» renders on every sponsored card in every rail, not just the directory.
- Lighthouse mobile: performance ≥ 90, accessibility ≥ 95 on `/`.
- Both gzip gates green.

---

## 7. After the home page — the rest of the redesign

Ordered by how much each screen moves the booking funnel, not by how easy it is. Each
becomes its own phase document when it starts. Recorded here so the home page is built
as part of a system rather than as an island.

| Order | Screen | Why it ranks here | The core change |
| --- | --- | --- | --- |
| **1** | **Provider portfolio** `/{username}` | The conversion page. Everything on the home page exists to deliver a visitor here, and it is the route with the tightest JS budget. | Photo-forward hero, services as a priced picker, availability above the fold, one persistent reserve bar. |
| **2** | **Booking / checkout** | Where money is agreed to and where abandonment is most expensive. | The `payableNowRial` vs `totalPriceRial` split stated on one line, not two screens. Never «مطمئنی؟» without a number. |
| **3** | **Login** | Blocks every authenticated action. | Two steps, one field each, autofill-correct OTP, no chrome competing with the single action. |
| **4** | **Reservations** | The return-visit surface; drives repeat bookings. | Status-first cards, the priced cancellation preview inline, add-to-calendar and directions where a client actually needs them. |
| **5** | **Profile / wallet / settings** | Lowest traffic, highest trust cost when wrong. | Credibility and wallet explained in plain Persian, not as scores. |

Two rules carry across all five and are the reason this is one program and not five
redesigns:

1. **A price is never shown without saying what is owed and when.** Deposit, guarantee
   fee, and remainder-at-the-chair appear together, every time, on every surface.
2. **A cancellation is priced, never blocked.** Every exit path names its cost before
   asking for consent.

---

## 8. Risks

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| **CSS gate blown** | **high** | Phase 1 reclaims first; measure every phase; stop and report rather than raise the ceiling |
| Main-chunk creep from a hoisted component | medium | Nothing new in `components/`; provider-route budget re-measured every phase |
| Mock data hides real-content bugs | medium | Fixtures include long names, null photo, null rating, null price |
| Empty rails on a young marketplace | **high** | Every rail self-hides; directory always renders |
| Samples rail has no endpoint at all | high | Mocked behind the seam; endpoint requested in §4; rail self-hides if unavailable |
