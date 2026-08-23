import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { getVerticals, search } from '@/api/discovery';
import { useResource } from '@/application/resource';
import type { SearchResults, Vertical } from '@/api/types';
import { useSession } from '@/auth/session';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/Skeleton';
import { ScissorsIcon } from '@/components/icons';
import { ProviderCard } from '@/features/home/ProviderCard';
import { homeCopy } from '@/features/home/copy';
import { useDebounced } from '@/features/home/useDebounced';
import { faDigits } from '@/domain/money';
import { PROVIDERS_BASE_URL } from '@/lib/env';
import { strings } from '@/lib/strings';
import { pageTitle, useHead } from '@/lib/useHead';
import { Button, Card } from '@/ui';

const H = homeCopy;
const PAGE_SIZE = 12;

/**
 * `/` — the home feed.
 *
 * ── WHY THIS REPLACED A LANDING PAGE ──────────────────────────────────────
 *
 * This route used to serve a dual-audience marketing page: a hero, three
 * "how it works" steps, a feature list, three trust cards and a
 * for-business panel. All of it was true and none of it belonged here.
 *
 * `inotex/landing/` is the marketing site, and it addresses all three
 * audiences — clients, providers and investors — properly. A second one
 * inside the booking app is a duplicate that drifts, and it spent the app's
 * single most valuable route on copy the visitor had, by definition, already
 * read in order to arrive. Worse, it made the product look like a tool a
 * salon buys rather than a place a client books: someone who landed on `/`
 * could not see a single salon.
 *
 * The master plan already contained the argument — D6-T04 is discovery
 * "on the landing surface". This is the same task with one fewer page.
 *
 * ── WHAT IT MUST CARRY, BEING THE ONLY ENTRY POINT ────────────────────────
 *
 * The landing page was the only route that linked to sign-in and to the
 * provider signup. Deleting it without re-homing those links would strand
 * both. They are at the bottom, under the feed, where they belong: someone
 * arriving cold wants to see salons, and the two calls to action are what
 * they want *after* that, not instead of it.
 */
export default function HomePage() {
  useHead({ title: pageTitle() });

  const [, navigate] = useLocation();
  const { status } = useSession();

  const [rawQuery, setRawQuery] = useState('');
  const [vertical, setVertical] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const q = useDebounced(rawQuery.trim());

  const verticals = useResource<Vertical[]>(
    '/public/verticals',
    () => getVerticals(),
    // The taxonomy changes when an admin inserts a row, which is not
    // something that happens while somebody is looking at the page.
    { staleMs: 5 * 60_000 },
  );

  const results = useResource<SearchResults>(
    `/public/search?q=${q}&vertical=${vertical ?? ''}&page=${page}`,
    () => search({ q, vertical: vertical ?? undefined, page, limit: PAGE_SIZE }),
    { staleMs: 60_000 },
  );

  const chips = useMemo(
    () => [
      { slug: null, label: H.categoryAll },
      ...(verticals.data ?? []).map((entry) => ({
        slug: entry.slug,
        label: entry.nameFa,
      })),
    ],
    [verticals.data],
  );

  function selectVertical(slug: string | null) {
    setVertical(slug);
    // A new filter starts at page 1. Filtering from page 3 asks for page 3
    // of a result set that may have one, and the feed goes empty for a
    // category that does have salons.
    setPage(1);
  }

  function changeQuery(value: string) {
    setRawQuery(value);
    setPage(1);
  }

  const data = results.data;
  const totalPages = data ? Math.max(Math.ceil(data.total / data.limit), 1) : 1;

  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-6 px-[clamp(1rem,4vw,2rem)] py-6">
      <section className="flex flex-col gap-3">
        <h1 className="text-[clamp(1.35rem,4.5vw,1.9rem)] font-bold leading-tight text-text">
          {H.heroTitle}
        </h1>
        <p className="max-w-[46ch] text-[0.9rem] leading-relaxed text-text-soft">
          {H.heroSubtitle}
        </p>

        <label className="flex flex-col gap-1.5">
          <span className="sr-only">{H.searchLabel}</span>
          <input
            type="search"
            value={rawQuery}
            onChange={(event) => changeQuery(event.target.value)}
            placeholder={H.searchPlaceholder}
            enterKeyHint="search"
            className="vg-input"
          />
        </label>
        {/* The server's own minimum, stated rather than enforced by silently
            dropping the term — a search box that ignores what was typed and
            says nothing looks broken. */}
        {rawQuery.trim().length === 1 && (
          <p className="text-[0.75rem] text-text-faint">{H.searchMinChars}</p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="sr-only">{H.categoriesTitle}</h2>
        {/* Horizontally scrollable rather than wrapped: the taxonomy is data
            and can grow, and a wrapping row would silently push the feed
            below the fold the day a fifth vertical is inserted. */}
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {chips.map((chip) => {
            const active = chip.slug === vertical;
            return (
              <button
                key={chip.slug ?? 'all'}
                type="button"
                onClick={() => selectVertical(chip.slug)}
                aria-pressed={active}
                className={[
                  'flex-none rounded-full px-3.5 py-1.5 text-[0.8rem] font-semibold transition-colors duration-150 ease-(--ease)',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  active
                    ? 'bg-accent text-accent-ink'
                    : 'bg-inactive-bg text-text-soft hover:text-text',
                ].join(' ')}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[1.05rem] font-bold text-text">
            {q ? H.resultsFor(q) : H.resultsTitle}
          </h2>
          {data && (
            <span className="text-[0.75rem] text-text-faint [font-variant-numeric:tabular-nums]">
              {H.resultsCount(faDigits(data.total))}
            </span>
          )}
        </div>

        {results.error && !data ? (
          <ErrorState
            title={H.failed}
            description={strings.errors.UNKNOWN}
          />
        ) : !data ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-[110px]" />
            <Skeleton className="h-[110px]" />
            <Skeleton className="h-[110px]" />
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState title={H.empty} description={H.emptyHint} />
        ) : (
          <ul className="flex flex-col gap-2">
            {data.items.map((result) => (
              <li key={result.id}>
                <ProviderCard
                  result={result}
                  verticals={verticals.data ?? []}
                />
              </li>
            ))}
          </ul>
        )}

        {data && totalPages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              {H.pagePrevious}
            </Button>
            <span className="text-[0.75rem] text-text-faint [font-variant-numeric:tabular-nums]">
              {faDigits(page)} / {faDigits(totalPages)}
            </span>
            <Button
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              {H.pageNext}
            </Button>
          </div>
        )}
      </section>

      {/* The rest of the app. These two links lived only on the page this
          one replaced, so they are re-homed here rather than dropped. */}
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
          <a href={PROVIDERS_BASE_URL} className="vg-btn vg-btn--secondary mt-1 w-fit">
            {H.businessCta}
          </a>
        </Card>
      </section>
    </main>
  );
}
