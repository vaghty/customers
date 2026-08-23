import { Link } from 'wouter';
import type { SearchResult, Vertical } from '@/api/types';
import { ImageIcon, MapPinIcon, StarIcon } from '@/components/icons';
import { homeCopy } from '@/features/home/copy';
import { faDigits, formatToman } from '@/domain/money';
import { assetUrl } from '@/lib/env';

const H = homeCopy;

/**
 * One salon in the feed.
 *
 * ── THE «تبلیغ» LABEL IS PART OF THE CONTRACT ─────────────────────────────
 *
 * `sponsored` is returned for every result and the server's own DTO comment
 * calls the label non-negotiable. It is rendered as a visible chip on the
 * card itself — not a subtle tint, not a footnote under the list — because a
 * paid placement a client cannot distinguish from an organic one is an
 * advertisement disguised as a recommendation. Vaghty's ordering IS the
 * product; the moment people stop trusting it, discovery is worth nothing to
 * the providers paying for it either.
 *
 * The density cap is enforced server-side and this component neither knows
 * nor decides how many sponsored cards appear.
 *
 * ── A MISSING PHOTO IS A NORMAL STATE ─────────────────────────────────────
 *
 * `coverPhotoUrl` is null for any provider who has not uploaded a portfolio,
 * which on a young marketplace is most of them. The placeholder is a real
 * designed state rather than a broken `<img>` — a failed image is a silent
 * 404 and an alt string, which reads as the app being broken rather than as
 * the salon not having pictures yet.
 */
export function ProviderCard({
  result,
  verticals,
}: {
  result: SearchResult;
  verticals: readonly Vertical[];
}) {
  // The taxonomy is data, so a slug this build has never seen is expected
  // rather than exceptional — fall back to the slug itself instead of
  // rendering an empty gap.
  const vertical = verticals.find((entry) => entry.slug === result.category);
  const categoryLabel = vertical?.nameFa ?? result.category;

  return (
    <Link
      href={`/${result.username}`}
      className="vg-surface group flex gap-3 overflow-hidden p-3 transition-shadow duration-150 ease-(--ease) hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <div className="relative h-[86px] w-[86px] flex-none overflow-hidden rounded-lg bg-inactive-bg">
        {result.coverPhotoUrl ? (
          <img
            src={assetUrl(result.coverPhotoUrl)}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-text-faint">
            <ImageIcon className="h-6 w-6" />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[0.95rem] font-bold text-text">
            {result.displayName}
          </h3>
          {result.sponsored && (
            <span
              className="flex-none rounded-full bg-inactive-bg px-2 py-0.5 text-[0.65rem] font-semibold text-text-soft"
              title={H.sponsoredExplain}
            >
              {H.sponsored}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.75rem] text-text-soft">
          <span>{categoryLabel}</span>
          {result.city && (
            <span className="flex items-center gap-0.5">
              <MapPinIcon className="h-3 w-3" />
              {result.city}
            </span>
          )}
          {result.distanceKm !== null && (
            <span>{H.distance(faDigits(result.distanceKm.toFixed(1)))}</span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          {/* The rating is stated in words alongside the star, so it is not
              carried by an icon a screen reader announces as nothing. */}
          {result.ratingAverage !== null ? (
            <span className="flex items-center gap-1 text-[0.78rem] text-text">
              <StarIcon className="h-3.5 w-3.5 text-accent" />
              <span className="[font-variant-numeric:tabular-nums]">
                {H.rating(
                  faDigits(result.ratingAverage.toFixed(1)),
                  faDigits(result.ratingCount),
                )}
              </span>
            </span>
          ) : (
            <span className="text-[0.75rem] text-text-faint">{H.unrated}</span>
          )}

          {/* Null, not zero. A provider with no active services has no price,
              and «از ۰ تومان» reads as a bug and prices a thing that does
              not exist. */}
          {result.startingPriceRial !== null ? (
            <span className="text-[0.82rem] font-bold text-text [font-variant-numeric:tabular-nums]">
              {H.fromPrice(formatToman(result.startingPriceRial))}
            </span>
          ) : (
            <span className="text-[0.75rem] text-text-faint">{H.noPrice}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
