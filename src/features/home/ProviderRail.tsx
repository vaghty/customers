import type { SearchResult, Vertical } from '@/api/types';
import { Skeleton } from '@/components/Skeleton';
import { ProviderTile } from '@/features/home/ProviderTile';
import { Rail } from '@/features/home/Rail';

/** Card width, shared by every provider rail so they read as one system. */
const ITEM_WIDTH = 'clamp(10.5rem, 44vw, 13rem)';

/**
 * A rail of salons — featured, top-rated or newest.
 *
 * ── THIS COMPONENT OWNS ONE POLICY: WHEN A SECTION DISAPPEARS ─────────────
 *
 * Vaghty is a young marketplace, so "this rail has nothing in it" is a
 * routine state, not a failure. Three cases and three different answers:
 *
 *   loading  → skeleton cards at the real width, so the page does not
 *              reflow when they resolve. A rail that pops into existence
 *              shoves everything below it down mid-scroll.
 *   empty    → the ENTIRE section unmounts, heading included. A heading over
 *              an empty box reads as a broken app; no heading reads as a
 *              page that simply does not have that section today.
 *   failed   → same as empty. A curated rail is not load-bearing, and an
 *              error card for it would be more alarming than its absence
 *              while the directory below still works. The directory is the
 *              surface that gets a real error state, because there the
 *              failure is the difference between a working page and a blank
 *              one.
 *
 * Putting that in one place is the point: three call sites making the same
 * judgement independently is three chances to get it wrong.
 */
export function ProviderRail({
  title,
  subtitle,
  seeAllHref,
  items,
  loading,
  verticals,
  /** Numbers the cards 1..n — the top-rated rail, where rank is the claim. */
  ranked = false,
}: {
  title: string;
  subtitle?: string;
  seeAllHref?: string;
  items: readonly SearchResult[] | undefined;
  loading: boolean;
  verticals: readonly Vertical[];
  ranked?: boolean;
}) {
  if (loading && !items) {
    return (
      <Rail title={title} subtitle={subtitle} itemWidth={ITEM_WIDTH}>
        {/* Sized by the same `.vg-tile` ratio the real card uses rather than
            by a height utility, so the placeholder is the exact shape of what
            replaces it — a skeleton that is nearly right still reflows the
            page when it resolves, which is the one thing it exists to
            prevent. It also mints no new CSS rule, which the 15 KB gate
            cares about more than it looks like it should. */}
        {[0, 1, 2].map((index) => (
          <Skeleton
            key={index}
            className="vg-tile"
            style={{ '--vg-tile-ratio': '16 / 10' } as React.CSSProperties}
          />
        ))}
      </Rail>
    );
  }

  if (!items || items.length === 0) return null;

  return (
    <Rail
      title={title}
      subtitle={subtitle}
      seeAllHref={seeAllHref}
      itemWidth={ITEM_WIDTH}
    >
      {items.map((result, index) => (
        <ProviderTile
          key={result.id}
          result={result}
          rank={ranked ? index + 1 : undefined}
          // The taxonomy is data, so a slug this build has never seen is
          // expected rather than exceptional — fall back to the slug itself
          // instead of rendering an empty gap.
          categoryLabel={
            verticals.find((entry) => entry.slug === result.category)?.nameFa ??
            result.category
          }
        />
      ))}
    </Rail>
  );
}
