/**
 * Fixtures for the three discovery-home rails that have no endpoint yet.
 *
 * ── WHAT IS MOCKED, AND WHAT DELIBERATELY IS NOT ──────────────────────────
 *
 * Only three things: the featured collection, the cross-provider work-sample
 * showcase, and the per-category provider counts. `docs/redesign/00-plan.md`
 * §4 names the endpoint that will replace each one. Everything else on the
 * home page — search, the category taxonomy, top-rated, newest, the full
 * directory — already has a working endpoint and calls it for real. Mocking
 * a live endpoint to make a design demo tidier is throwing away working code
 * and hiding the shapes the server actually returns.
 *
 * ── WHY THIS DATA IS AWKWARD ON PURPOSE ───────────────────────────────────
 *
 * Lorem-ipsum fixtures make a layout look finished and hide every bug real
 * content causes. These are tuned to break things instead:
 *
 *   - `سالن زیبایی و آرایش تخصصی بانوان نگین شهر` is long enough to force
 *     the truncation path on every card size.
 *   - Two providers have `coverPhotoUrl: null` — the majority state on a
 *     young marketplace, and the reason ProviderCard has a designed
 *     placeholder rather than a broken <img>.
 *   - One has `ratingAverage: null` with `ratingCount: 0` (unrated, which is
 *     NOT zero-rated) and one has `startingPriceRial: null` (no active
 *     service, which is NOT a price of zero).
 *   - One is `sponsored: true`, so the «تبلیغ» label is exercised in a rail
 *     and not only in the directory list.
 *
 * ── THE COVER ART IS NOT A PHOTOGRAPH ─────────────────────────────────────
 *
 * `/mock/cover-N.svg` are abstract brand-ramp gradients generated into
 * `public/mock/`. They are static files, so they cost the bundle nothing, and
 * they are honestly placeholder art rather than stock photos pretending to be
 * these salons' real work. Delete the folder with this file.
 */
import type { SearchResult } from '@/api/types';

/** A work sample: one portfolio image plus the provider it belongs to. */
export interface ShowcaseItem {
  id: string;
  photoUrl: string;
  provider: Pick<SearchResult, 'username' | 'displayName' | 'category'>;
}

/** A named, ordered rail of providers — editorial or paid placement. */
export interface Collection {
  slug: string;
  titleFa: string;
  items: SearchResult[];
}

function provider(
  seed: number,
  over: Partial<SearchResult> & Pick<SearchResult, 'username' | 'displayName'>,
): SearchResult {
  return {
    id: `mock-${seed}`,
    category: 'barber',
    city: 'تهران',
    bio: null,
    distanceKm: null,
    ratingAverage: 4.6,
    ratingCount: 40,
    sponsored: false,
    coverPhotoUrl: `/mock/cover-${seed}.svg`,
    serviceCount: 6,
    startingPriceRial: 2_500_000,
    ...over,
  };
}

const FEATURED: SearchResult[] = [
  provider(1, {
    username: 'negin-beauty',
    displayName: 'سالن زیبایی و آرایش تخصصی بانوان نگین شهر',
    category: 'makeup_artist',
    city: 'تهران، سعادت‌آباد',
    ratingAverage: 4.9,
    ratingCount: 213,
    startingPriceRial: 8_500_000,
    serviceCount: 14,
  }),
  provider(2, {
    username: 'barber-arman',
    displayName: 'آرایشگاه مردانه آرمان',
    city: 'تهران، ونک',
    ratingAverage: 4.8,
    ratingCount: 156,
    startingPriceRial: 1_800_000,
  }),
  provider(3, {
    username: 'ink-house',
    displayName: 'اینک هاوس',
    category: 'tattoo_artist',
    city: 'تهران، جردن',
    ratingAverage: 4.9,
    ratingCount: 88,
    startingPriceRial: 12_000_000,
    sponsored: true,
  }),
  provider(4, {
    username: 'roya-nails',
    displayName: 'ناخن‌کده رویا',
    category: 'makeup_artist',
    city: 'کرج، عظیمیه',
    ratingAverage: 4.7,
    ratingCount: 61,
    startingPriceRial: 3_200_000,
  }),
  provider(5, {
    // No photo, no rating, no price — a provider who signed up this morning.
    username: 'salon-tazeh',
    displayName: 'سالن تازه',
    city: 'اصفهان',
    coverPhotoUrl: null,
    ratingAverage: null,
    ratingCount: 0,
    startingPriceRial: null,
    serviceCount: 0,
  }),
  provider(6, {
    username: 'atelier-shab',
    displayName: 'آتلیه شب',
    category: 'makeup_artist',
    city: 'مشهد',
    coverPhotoUrl: null,
    ratingAverage: 4.4,
    ratingCount: 27,
    startingPriceRial: 6_000_000,
  }),
];

export const MOCK_COLLECTIONS: Record<string, Collection> = {
  featured: { slug: 'featured', titleFa: 'سالن‌های برگزیده', items: FEATURED },
};

/**
 * Work samples. Eight tiles from six providers — a real showcase repeats a
 * provider, and a rail that silently assumes one tile per provider breaks the
 * first time it does not.
 */
export const MOCK_SHOWCASE: ShowcaseItem[] = [
  ['negin-beauty', 'سالن زیبایی و آرایش تخصصی بانوان نگین شهر', 'makeup_artist', 1],
  ['ink-house', 'اینک هاوس', 'tattoo_artist', 3],
  ['barber-arman', 'آرایشگاه مردانه آرمان', 'barber', 2],
  ['roya-nails', 'ناخن‌کده رویا', 'makeup_artist', 4],
  ['ink-house', 'اینک هاوس', 'tattoo_artist', 7],
  ['atelier-shab', 'آتلیه شب', 'makeup_artist', 6],
  ['negin-beauty', 'سالن زیبایی و آرایش تخصصی بانوان نگین شهر', 'makeup_artist', 8],
  ['barber-arman', 'آرایشگاه مردانه آرمان', 'barber', 5],
].map(([username, displayName, category, seed], index) => ({
  id: `sample-${index}`,
  photoUrl: `/mock/cover-${seed as number}.svg`,
  provider: {
    username: username as string,
    displayName: displayName as string,
    category: category as string,
  },
}));

/**
 * Per-category provider counts, keyed by vertical slug. A slug this map has
 * never seen is the expected case — the taxonomy is data — so the caller
 * falls back to no count rather than to zero. «۰ سالن» on a category that has
 * salons is worse than showing nothing.
 */
export const MOCK_CATEGORY_COUNTS: Record<string, number> = {
  barber: 348,
  makeup_artist: 512,
  tattoo_artist: 96,
  nail_artist: 174,
  skincare: 63,
  other: 41,
};
