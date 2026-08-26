/**
 * The discovery home's data layer — and the single seam where "mocked" ends.
 *
 * ── WHY EVERY RAIL GOES THROUGH THIS ONE FILE ─────────────────────────────
 *
 * Three of the home page's sections have no endpoint yet and three already
 * do. If components knew which was which, connecting the backend later would
 * mean editing components — and a component that changes shape when its data
 * source changes was never really decoupled from it. Every rail therefore
 * calls a function here, and this module is the only place in the app that
 * knows a fixture exists. When the three endpoints ship, this file changes
 * and nothing else does.
 *
 * `fetch` still appears only under `src/api/` (CLAUDE.md), and the fixtures
 * are behind `USE_MOCK_HOME`, so with the flag off Rollup drops
 * `home.mock.ts` from the bundle entirely.
 *
 * ── THE RAILS THAT ARE ALREADY REAL ARE NOT MOCKED ────────────────────────
 *
 * `/public/search` supports `sort=rating` and `sort=newest`, and
 * `/public/verticals` returns the taxonomy. Top-rated, newest, the category
 * chips and the full directory are therefore live calls today. Replacing
 * working endpoints with fixtures to make a design review tidier would be
 * deleting working code and hiding the shapes the server actually returns —
 * including the empty ones, which a young marketplace will produce a lot of.
 */
import { search, getVerticals } from '@/api/discovery';
import type { SearchResult, Vertical } from '@/api/types';
import { USE_MOCK_HOME } from '@/lib/env';
import {
  MOCK_CATEGORY_COUNTS,
  MOCK_COLLECTIONS,
  MOCK_SHOWCASE,
  type Collection,
  type ShowcaseItem,
} from '@/api/home.mock';

export type { Collection, ShowcaseItem };

/** A vertical plus the count the chips render. `null` count = unknown. */
export interface HomeCategory extends Vertical {
  providerCount: number | null;
}

/**
 * The taxonomy, with counts.
 *
 * The verticals themselves are live. Only the count is mocked, and it is
 * `null` for any slug the fixture has never seen — the taxonomy is data, so
 * an unknown slug is the expected case, and «۰ سالن» on a category that has
 * salons reads as a bug rather than as a missing number.
 *
 * TODO(api): drop the fixture once `VerticalResponse` carries `providerCount`
 * — one integer on an endpoint that already exists (plan §4, item 3).
 */
export async function getHomeCategories(options?: {
  signal?: AbortSignal;
}): Promise<HomeCategory[]> {
  const verticals = await getVerticals(options);
  return verticals
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((vertical) => ({
      ...vertical,
      providerCount: USE_MOCK_HOME
        ? (MOCK_CATEGORY_COUNTS[vertical.slug] ?? null)
        : null,
    }));
}

/**
 * A named editorial or paid rail.
 *
 * Returns `null` — not an empty collection — when there is nothing to show,
 * because the caller's contract is "hide the whole section", and an empty
 * array would have it render a heading over a void.
 *
 * TODO(api): `GET /public/collections/:slug` → `{ titleFa, items }` where
 * items are `SearchResultResponse`. Sponsored entries keep `sponsored: true`;
 * the «تبلیغ» label rule applies in a rail exactly as it does in the list.
 */
export function getCollection(slug: string): Promise<Collection | null> {
  // No `signal` parameter while this is a fixture: an abort signal nothing
  // can act on is a lie about cancellability. The real call takes one, and
  // adding it back is part of replacing this body.
  if (!USE_MOCK_HOME) return Promise.resolve(null);
  return Promise.resolve(MOCK_COLLECTIONS[slug] ?? null);
}

/**
 * Cross-provider work samples — the rail that sells a beauty service.
 *
 * Nobody books a tattoo artist from a star rating. These images are already
 * public on each provider's profile; the rail only surfaces them where a
 * visitor who has not chosen a provider yet can actually see them.
 *
 * TODO(api): `GET /public/showcase?limit=` → `{ photoUrl, provider }[]`,
 * aggregating portfolio index-0 photos across approved providers. Public data
 * only — it discloses nothing that the profile does not.
 */
export function getShowcase(limit = 12): Promise<ShowcaseItem[]> {
  if (!USE_MOCK_HOME) return Promise.resolve([]);
  return Promise.resolve(MOCK_SHOWCASE.slice(0, limit));
}

/**
 * Highest-rated providers. Live.
 *
 * `sort=rating` is a supported value of the real endpoint, so this is a thin
 * named wrapper rather than a fixture — the name is what the rail means, and
 * `sort` is what the server calls it.
 */
export async function getTopRated(
  limit = 10,
  options?: { signal?: AbortSignal },
): Promise<SearchResult[]> {
  const page = await search({ sort: 'rating', limit }, options);
  return page.items;
}

/**
 * Newly joined providers. Live, `sort=newest`.
 *
 * This rail is supply-side fairness, not filler: a provider who joins a
 * marketplace with no reviews is invisible under every other sort, and a
 * marketplace that cannot get a new provider their first booking does not
 * keep new providers.
 */
export async function getNewProviders(
  limit = 10,
  options?: { signal?: AbortSignal },
): Promise<SearchResult[]> {
  const page = await search({ sort: 'newest', limit }, options);
  return page.items;
}
