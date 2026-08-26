import { search } from '@/api/discovery';
import type { SearchResults, Vertical } from '@/api/types';
import { useResource } from '@/application/resource';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/Skeleton';
import { ProviderCard } from '@/features/home/ProviderCard';
import { homeCopy } from '@/features/home/copy';
import { faDigits } from '@/domain/money';
import { strings } from '@/lib/strings';
import { Button } from '@/ui';

const H = homeCopy;
const PAGE_SIZE = 12;

/**
 * The exhaustive directory: every salon, filtered, paginated, vertical.
 *
 * ── WHY THE OLD FLAT FEED SURVIVED THE REDESIGN ───────────────────────────
 *
 * The rails above are curation, and curation is a claim about a handful of
 * salons. This is the fallback for everyone the claims did not convince, and
 * for the visitor who typed something — a search result is by definition not
 * a curated rail. It is also the only section that must never hide itself:
 * when a rail has nothing, the page quietly has one fewer section; when THIS
 * has nothing, the visitor asked a question and is owed an answer, which is
 * why it is the one surface here with a real empty state and a real error
 * state rather than an unmount.
 *
 * ── PAGINATION, NOT INFINITE SCROLL ───────────────────────────────────────
 *
 * Infinite scroll would destroy the footer, and the footer carries sign-in,
 * the provider signup and the PWA install guide — the last of which matters
 * more than usual here, because most traffic arrives in Instagram's in-app
 * browser where the install banner never fires and the manual guide is the
 * only route to it. A page whose end nobody can reach is a page with no way
 * out of the feed.
 */
export function DirectoryFeed({
  q,
  vertical,
  page,
  onPageChange,
  verticals,
}: {
  q: string;
  vertical: string | null;
  page: number;
  onPageChange: (page: number) => void;
  verticals: readonly Vertical[];
}) {
  const results = useResource<SearchResults>(
    `/public/search?q=${q}&vertical=${vertical ?? ''}&page=${page}`,
    () => search({ q, vertical: vertical ?? undefined, page, limit: PAGE_SIZE }),
    { staleMs: 60_000 },
  );

  const data = results.data;
  const totalPages = data ? Math.max(Math.ceil(data.total / data.limit), 1) : 1;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[0.98rem] font-bold text-text">
          {q ? H.resultsFor(q) : H.directoryTitle}
        </h2>
        {data && (
          <span className="text-[0.75rem] text-text-faint [font-variant-numeric:tabular-nums]">
            {H.resultsCount(faDigits(data.total))}
          </span>
        )}
      </div>

      {results.error && !data ? (
        <ErrorState title={H.failed} description={strings.errors.UNKNOWN} />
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
              <ProviderCard result={result} verticals={verticals} />
            </li>
          ))}
        </ul>
      )}

      {data && totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="secondary"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            {H.pagePrevious}
          </Button>
          <span className="text-[0.75rem] text-text-faint [font-variant-numeric:tabular-nums]">
            {faDigits(page)} / {faDigits(totalPages)}
          </span>
          <Button
            variant="secondary"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            {H.pageNext}
          </Button>
        </div>
      )}
    </section>
  );
}
