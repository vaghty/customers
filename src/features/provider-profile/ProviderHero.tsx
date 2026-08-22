import { MapPinIcon } from '@/components/icons';
import { faDigits } from '@/domain/money';
import { StarRating } from '@/features/reviews/StarRating';
import { assetUrl } from '@/lib/env';
import { strings } from '@/lib/strings';
import type { PublicProviderResponse } from '@/api/types';
import { Card } from '@/ui';

interface ProviderHeroProps {
  provider: PublicProviderResponse;
  delay?: number;
  className?: string;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

/**
 * Identity zone of the provider page — a real profile header (cover, avatar,
 * name, category, address) rather than a compact card, because this page is
 * the destination of every shared link and carries the whole first
 * impression. No phone number here — see roadmap §4.
 */
export function ProviderHero({
  provider,
  delay,
  className,
}: ProviderHeroProps) {
  const sortedPhotos = [...provider.photos].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  const coverPhoto = sortedPhotos[0];
  const categoryLabel = strings.provider.categoryLabel[provider.category];

  return (
    <Card flush delay={delay} className={`overflow-hidden ${className ?? ''}`}>
      {/* Cover — the provider's own photo when they have one, the brand
          gradient when they don't, so the layout never collapses. */}
      <div className="relative h-[7.5rem] w-full sm:h-[9rem]">
        {coverPhoto ? (
          <img
            src={assetUrl(coverPhoto.url)}
            alt={strings.provider.coverAlt(provider.displayName)}
            className="h-full w-full object-cover"
            // This is the LCP element on the route every shared link lands on.
            // `fetchPriority` is the lever that matters here rather than a
            // <link rel="preload">: the URL only exists once the profile
            // request has resolved, so a preload injected at that point is
            // racing the <img> it would be preloading.
            fetchPriority="high"
            decoding="async"
          />
        ) : (
          <div
            className="vg-avatar-fallback h-full w-full"
            aria-hidden="true"
          />
        )}
        {/* Scrim: keeps the avatar edge legible over any photo. */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-card-solid/85 to-transparent"
          aria-hidden="true"
        />
      </div>

      {/* `relative z-10` is load-bearing: the cover above is positioned, and a
          positioned sibling paints over static content no matter the DOM
          order — without this the cover swallows the overlapping avatar. */}
      <div className="relative z-10 px-[1.4rem] pb-[1.35rem]">
        {/* Avatar overlaps the cover — the Booksy signature. */}
        <div className="-mt-9 mb-3 flex items-end gap-3">
          {coverPhoto ? (
            <img
              src={assetUrl(coverPhoto.url)}
              // Deliberately the same URL as the cover above: one network
              // request, two placements, served from the memory cache the
              // second time. Please do not "fix" this into a separate avatar
              // fetch — it would double the image weight on the app's most
              // bandwidth-sensitive route to show the same picture.
              alt={strings.provider.avatarAlt(provider.displayName)}
              className="h-[4.5rem] w-[4.5rem] flex-none rounded-full border-4 border-card-solid object-cover shadow-card"
              decoding="async"
            />
          ) : (
            <div
              className="vg-avatar-fallback flex h-[4.5rem] w-[4.5rem] flex-none items-center justify-center rounded-full border-4 border-card-solid text-[1.5rem] font-bold shadow-card"
              aria-hidden="true"
            >
              {initialsOf(provider.displayName)}
            </div>
          )}
        </div>

        <h1 className="m-0 text-[1.35rem] font-bold leading-tight text-text">
          {provider.displayName}
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-accent-wash px-2.5 py-1 text-[0.75rem] font-semibold text-accent">
            {categoryLabel}
          </span>
          {/* Rendered only when there is a real rating. A provider with no
              reviews shows nothing here — which is why `ratingAverage` is
              null rather than 0 on the wire, and why the "coming soon"
              placeholder that used to sit here was removed rather than
              left promising something. */}
          {provider.ratingAverage !== null && provider.ratingCount > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <StarRating value={provider.ratingAverage} />
              <span className="text-[0.75rem] font-semibold text-text [font-variant-numeric:tabular-nums]">
                {faDigits(
                  provider.ratingAverage.toFixed(1).replace('.', '٫'),
                )}
              </span>
              <span className="text-[0.75rem] text-text-faint">
                {strings.reviews.countLabel(faDigits(provider.ratingCount))}
              </span>
            </span>
          )}
        </div>

        {/* The address is a link, not a label. A client reading this page is
            deciding whether they can get there; an inert string makes them
            copy it into another app by hand. Opens in a new tab so the booking
            they were part-way through is still here when they come back. */}
        {provider.address && (
          <a
            href={`https://maps.google.com/?q=${encodeURIComponent(provider.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 flex items-start gap-1.5 rounded-sm text-[0.82rem] leading-relaxed text-text-soft underline-offset-2 hover:text-accent hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <MapPinIcon className="mt-0.5 h-4 w-4 flex-none text-text-faint" />
            {provider.address}
          </a>
        )}

        {provider.bio && (
          <p className="mt-3 border-t border-hair pt-3 text-[0.88rem] leading-[1.7] text-text-soft">
            {provider.bio}
          </p>
        )}
      </div>
    </Card>
  );
}
