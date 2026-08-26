import { useState } from 'react';
import { useLocation } from 'wouter';
import {
  getCollection,
  getHomeCategories,
  getNewProviders,
  getShowcase,
  getTopRated,
  type Collection,
  type HomeCategory,
  type ShowcaseItem,
} from '@/api/home';
import type { SearchResult } from '@/api/types';
import { useResource } from '@/application/resource';
import { useSession } from '@/auth/session';
import { ScissorsIcon } from '@/components/icons';
import { CategoryRail } from '@/features/home/CategoryRail';
import { DirectoryFeed } from '@/features/home/DirectoryFeed';
import { ProviderRail } from '@/features/home/ProviderRail';
import { SearchHero } from '@/features/home/SearchHero';
import { ShowcaseRail } from '@/features/home/ShowcaseRail';
import { TrustStrip } from '@/features/home/TrustStrip';
import { homeCopy } from '@/features/home/copy';
import { useDebounced } from '@/features/home/useDebounced';
import { PROVIDERS_BASE_URL } from '@/lib/env';
import { pageTitle, useHead } from '@/lib/useHead';
import { Button, Card } from '@/ui';

const H = homeCopy;

/**
 * `/` — the discovery home.
 *
 * ── WHY THIS IS NOT A LANDING PAGE, AND MUST NOT BECOME ONE ───────────────
 *
 * This route used to serve a dual-audience marketing page: a hero, three
 * "how it works" steps, a feature list, three trust cards and a for-business
 * panel. All of it was true and none of it belonged here. `inotex/landing/`
 * is the marketing site and it addresses clients, providers and investors
 * properly; a second one inside the booking app is a duplicate that drifts,
 * and it spent the app's single most valuable route on copy the visitor had
 * by definition already read in order to arrive. Worse, it made the product
 * look like a tool a salon buys rather than a place a client books: someone
 * who landed on `/` could not see a single salon.
 *
 * The 2026-08 redesign (`docs/redesign/00-plan.md`) rebuilt this page as a
 * rich discovery surface — categories, curated rails, work samples — and that
 * is emphatically NOT a return of the landing page. Every section here is a
 * route to a specific salon. The one thing that would violate the rule is a
 * value proposition addressed to someone deciding whether to use Vaghty at
 * all, and there is none.
 *
 * ── THE PAGE HAS TWO MODES, AND THAT IS THE CENTRAL DESIGN DECISION ───────
 *
 * BROWSING (no query, no category) — the visitor has no salon in mind, so
 * the page leads with curation: categories, featured, top-rated, work
 * samples, newcomers, and the full directory underneath as the fallback.
 *
 * SEARCHING (a query or a category) — the visitor has stated an intent, and
 * every curated rail instantly becomes noise. «سالن‌های برگزیده» sitting
 * above the results for «کوتاهی مو» is the page ignoring what was just
 * asked. So the rails unmount and the directory rises to meet the search
 * field. This also removes the need for any scroll-into-view trickery when a
 * category is tapped: the results are already where the rails were.
 *
 * The category rail itself survives both modes — it is the control, not the
 * content, and hiding the way back to «همه» would trap the visitor in a
 * filter.
 *
 * ── ORDER IS A NARROWING FUNNEL ───────────────────────────────────────────
 *
 * Search → categories → curation → directory runs from the most specific
 * intent to the vaguest. A visitor with a plan never scrolls; a visitor
 * without one scrolls and is fed progressively broader prompts. Nobody is
 * asked to scroll past content they cannot use. The trust strip is the one
 * section placed by a different rule — see `TrustStrip`'s own comment.
 *
 * ── WHAT THIS PAGE STILL CARRIES BECAUSE IT IS THE ONLY ENTRY POINT ───────
 *
 * The deleted landing page was the only route that linked to sign-in and to
 * the provider signup. They are at the bottom, under the feed, where they
 * belong: someone arriving cold wants to see salons, and those two calls to
 * action are what they want *after* that, not instead of it.
 */
export default function HomePage() {
  useHead({ title: pageTitle() });

  const [, navigate] = useLocation();
  const { status } = useSession();

  const [rawQuery, setRawQuery] = useState('');
  const [vertical, setVertical] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const q = useDebounced(rawQuery.trim());
  const browsing = !q && !vertical;

  // The taxonomy changes when an admin inserts a row, which is not something
  // that happens while somebody is looking at the page.
  const categories = useResource<HomeCategory[]>(
    '/home/categories',
    () => getHomeCategories(),
    { staleMs: 5 * 60_000 },
  );

  // Every curated rail is fetched only while browsing. `useResource` never
  // fires for a key it is not asked for, so switching into search mode also
  // stops the requests — a page that keeps loading the sections it just hid
  // is spending a mobile visitor's data on content nobody will see.
  const featured = useResource<Collection | null>(
    browsing ? '/home/collections/featured' : null,
    () => getCollection('featured'),
    { staleMs: 5 * 60_000 },
  );
  const topRated = useResource<SearchResult[]>(
    browsing ? '/home/top-rated' : null,
    () => getTopRated(10),
    { staleMs: 5 * 60_000 },
  );
  const showcase = useResource<ShowcaseItem[]>(
    browsing ? '/home/showcase' : null,
    () => getShowcase(12),
    { staleMs: 5 * 60_000 },
  );
  const newest = useResource<SearchResult[]>(
    browsing ? '/home/newest' : null,
    () => getNewProviders(10),
    { staleMs: 5 * 60_000 },
  );

  const verticals = categories.data ?? [];

  function selectVertical(slug: string | null) {
    // Toggling off a selected category returns to browsing rather than
    // re-running the same filter, so the chip is a switch and not a one-way
    // door.
    setVertical((current) => (current === slug ? null : slug));
    // A new filter starts at page 1. Filtering from page 3 asks for page 3 of
    // a result set that may have one, and the feed goes empty for a category
    // that does have salons.
    setPage(1);
  }

  function changeQuery(value: string) {
    setRawQuery(value);
    setPage(1);
  }

  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-7 px-[clamp(1rem,4vw,2rem)] py-5">
      <SearchHero value={rawQuery} onChange={changeQuery} />

      <CategoryRail
        categories={verticals}
        active={vertical}
        onSelect={selectVertical}
      />

      {browsing && (
        <>
          <ProviderRail
            title={featured.data?.titleFa ?? H.featuredTitle}
            subtitle={H.featuredSubtitle}
            items={featured.data?.items}
            loading={featured.isLoading}
            verticals={verticals}
          />

          <ProviderRail
            title={H.topRatedTitle}
            subtitle={H.topRatedSubtitle}
            items={topRated.data}
            loading={topRated.isLoading}
            verticals={verticals}
            ranked
          />

          <ShowcaseRail items={showcase.data ?? []} />

          <TrustStrip />

          <ProviderRail
            title={H.newTitle}
            subtitle={H.newSubtitle}
            items={newest.data}
            loading={newest.isLoading}
            verticals={verticals}
          />
        </>
      )}

      <DirectoryFeed
        q={q}
        vertical={vertical}
        page={page}
        onPageChange={setPage}
        verticals={verticals}
      />

      {/* The rest of the app. These two links lived only on the page this one
          replaced, so they are re-homed here rather than dropped. */}
      <section className="flex flex-col gap-3 sm:flex-row">
        <Card className="flex flex-1 flex-col gap-2">
          <span className="text-[0.9rem] font-semibold text-text">
            {status === 'authenticated' ? H.yourBookingsTitle : H.signInCta}
          </span>
          <span className="text-[0.8rem] leading-relaxed text-text-soft">
            {status === 'authenticated' ? H.yourBookingsBody : H.signInBody}
          </span>
          <div className="mt-1">
            <Button
              variant="secondary"
              onClick={() =>
                navigate(
                  status === 'authenticated'
                    ? '/profile?tab=reservations'
                    : '/login',
                )
              }
            >
              {status === 'authenticated' ? H.yourBookingsCta : H.signInCta}
            </Button>
          </div>
        </Card>

        <Card className="flex flex-1 flex-col gap-2">
          <span className="flex items-center gap-1.5 text-[0.9rem] font-semibold text-text">
            <ScissorsIcon className="h-4 w-4 text-accent" />
            {H.businessTag}
          </span>
          <span className="text-[0.8rem] leading-relaxed text-text-soft">
            {H.businessBody}
          </span>
          {/* A separate origin, so a plain anchor — a wouter <Link> would
              never resolve. */}
          <a
            href={PROVIDERS_BASE_URL}
            className="vg-btn vg-btn--secondary mt-1 w-fit"
          >
            {H.businessCta}
          </a>
        </Card>
      </section>
    </main>
  );
}
