import { Link } from 'wouter';
import type { SearchResult } from '@/api/types';
import { ImageIcon, StarIcon } from '@/components/icons';
import { homeCopy } from '@/features/home/copy';
import { faDigits, formatToman } from '@/domain/money';
import { assetUrl } from '@/lib/env';

const H = homeCopy;

/**
 * One salon as a rail card — the image-forward counterpart to the list-row
 * `ProviderCard` used by the directory at the bottom of the page.
 *
 * ── WHY A SECOND CARD AND NOT A VARIANT OF THE FIRST ──────────────────────
 *
 * They answer different questions. The directory row answers "is this the one
 * I am looking for?" for someone comparing a list, so it leads with the name
 * and keeps the photo to an 86px thumbnail. This one answers "do I want to
 * look at this at all?" for someone browsing with no candidate in mind, so
 * the photograph is the card and everything else sits under it. Folding both
 * into one component with a `layout` prop would produce a component whose two
 * branches share nothing but a data type.
 *
 * ── THE «تبلیغ» LABEL APPLIES HERE TOO ────────────────────────────────────
 *
 * `sponsored` is on every `SearchResultResponse`, and the rule that a paid
 * placement must be visibly labelled does not weaken because the placement is
 * in a curated rail rather than a search result list. If anything it matters
 * more here: a rail titled «سالن‌های برگزیده» is an editorial claim, and a
 * paid slot inside one that is not marked is exactly the thing that makes
 * people stop trusting the ordering — which is the product.
 *
 * ── EVERY FIELD ON THIS CARD IS NULLABLE AND MEANS SOMETHING WHEN NULL ────
 *
 * `coverPhotoUrl: null` is the majority state on a young marketplace, not an
 * error. `ratingAverage: null` is *unrated*, which must never render as zero
 * stars — a new salon is not a bad salon. `startingPriceRial: null` is "no
 * active service", which must never render as «از ۰ تومان».
 */
export function ProviderTile({
  result,
  categoryLabel,
  /** Rank badge for the top-rated rail; omitted everywhere else. */
  rank,
}: {
  result: SearchResult;
  categoryLabel: string;
  rank?: number;
}) {
  return (
    <Link
      href={`/${result.username}`}
      className="group flex flex-col gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <div
        className="vg-tile shadow-card transition-transform duration-150 ease-(--ease) group-hover:-translate-y-0.5"
        style={{ '--vg-tile-ratio': '16 / 10' } as React.CSSProperties}
      >
        {result.coverPhotoUrl ? (
          <img
            src={assetUrl(result.coverPhotoUrl)}
            alt=""
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-text-faint">
            <ImageIcon className="h-7 w-7" />
          </span>
        )}

        {rank !== undefined && (
          <span className="absolute top-2 start-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-card-solid px-1.5 text-[0.72rem] font-bold text-text [font-variant-numeric:tabular-nums]">
            {faDigits(rank)}
          </span>
        )}

        {result.sponsored && (
          <span
            className="absolute top-2 end-2 rounded-full bg-card-solid px-2 py-0.5 text-[0.65rem] font-semibold text-text-soft"
            title={H.sponsoredExplain}
          >
            {H.sponsored}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="truncate text-[0.85rem] font-bold text-text">
          {result.displayName}
        </h3>

        <div className="flex items-center gap-x-2 text-[0.75rem] text-text-faint">
          <span className="truncate">{categoryLabel}</span>
          {result.city && <span className="truncate">· {result.city}</span>}
        </div>

        <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2">
          {/* The rating is stated in words next to the star, so it is not
              carried by an icon a screen reader announces as nothing. */}
          {result.ratingAverage !== null ? (
            <span className="flex items-center gap-1 text-[0.75rem] text-text">
              <StarIcon className="h-3.5 w-3.5 text-accent" />
              <span className="[font-variant-numeric:tabular-nums]">
                {faDigits(result.ratingAverage.toFixed(1))}
              </span>
            </span>
          ) : (
            <span className="text-[0.75rem] text-text-faint">{H.unrated}</span>
          )}

          {result.startingPriceRial !== null && (
            <span className="text-[0.78rem] font-bold text-text [font-variant-numeric:tabular-nums]">
              {H.fromPrice(formatToman(result.startingPriceRial))}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
