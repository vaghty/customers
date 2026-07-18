import { Suspense, lazy, useMemo, useState } from 'react';
import { Card, CardTitle } from '@/components/Card';
import type { LightboxImage } from '@/components/Lightbox';
import { UPLOADS_BASE_URL } from '@/lib/env';
import { faDigits } from '@/lib/format';
import { strings } from '@/lib/strings';
import type { ProviderPhoto } from '@/api/types';

// Only needed once someone actually opens a photo, so it stays off the
// provider route's initial chunk.
const Lightbox = lazy(() => import('@/components/Lightbox'));

interface GalleryProps {
  photos: ProviderPhoto[];
  providerName: string;
  delay?: number;
  className?: string;
}

/**
 * Portfolio grid. Shows **every** photo (the previous profile card capped at
 * three with no way to see more) and opens a full-screen viewer on tap.
 * Images are lazy + async-decoded and sized by a fixed aspect ratio, so the
 * grid reserves its space and contributes no layout shift.
 */
export function Gallery({
  photos,
  providerName,
  delay,
  className,
}: GalleryProps) {
  const [openAt, setOpenAt] = useState<number | null>(null);

  const sorted = useMemo(
    () => [...photos].sort((a, b) => a.sortOrder - b.sortOrder),
    [photos],
  );

  const images: LightboxImage[] = useMemo(
    () =>
      sorted.map((photo, index) => ({
        id: photo.id,
        src: `${UPLOADS_BASE_URL}${photo.url}`,
        alt: strings.provider.portfolioAlt(providerName, faDigits(index + 1)),
      })),
    [sorted, providerName],
  );

  if (images.length === 0) return null;

  return (
    <Card delay={delay} className={className}>
      <div className="mb-[0.9rem] flex items-baseline justify-between gap-2">
        <CardTitle className="mb-0">{strings.provider.galleryTitle}</CardTitle>
        <span className="text-[0.72rem] text-text-faint [font-variant-numeric:tabular-nums]">
          {strings.provider.galleryCount(faDigits(images.length))}
        </span>
      </div>

      {/* 3-up on phones; 4-up on the wide single-column tablet layout; back to
          3-up inside the narrow desktop sidebar. */}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 min-[960px]:grid-cols-3">
        {images.map((image, index) => (
          <li key={image.id}>
            <button
              type="button"
              onClick={() => setOpenAt(index)}
              aria-label={strings.provider.galleryOpen(faDigits(index + 1))}
              className="block w-full overflow-hidden rounded-sm border border-hair transition-[transform,border-color] duration-200 ease-(--ease) hover:-translate-y-0.5 hover:border-card-border focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              <img
                src={image.src}
                alt={image.alt}
                loading="lazy"
                decoding="async"
                className="aspect-square w-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      {openAt !== null && (
        <Suspense fallback={null}>
          <Lightbox
            images={images}
            startIndex={openAt}
            onClose={() => setOpenAt(null)}
          />
        </Suspense>
      )}
    </Card>
  );
}
