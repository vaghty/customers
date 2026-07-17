import { Card } from '@/components/Card';
import { UPLOADS_BASE_URL } from '@/lib/env';
import { faDigits } from '@/lib/format';
import { strings } from '@/lib/strings';
import type { PublicProviderResponse } from '@/api/types';

interface ProfileCardProps {
  provider: PublicProviderResponse;
  delay?: number;
  className?: string;
}

const MAX_PORTFOLIO_THUMBS = 3;

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

/** Identity zone of the provider page (mockup .card-profile). No phone number here — see roadmap §4. */
export function ProfileCard({ provider, delay, className }: ProfileCardProps) {
  const sortedPhotos = [...provider.photos].sort((a, b) => a.sortOrder - b.sortOrder);
  const avatarPhoto = sortedPhotos[0];
  const portfolio = sortedPhotos.slice(0, MAX_PORTFOLIO_THUMBS);
  const categoryLabel = strings.provider.categoryLabel[provider.category];

  return (
    <Card delay={delay} className={className}>
      <div className="flex items-start gap-4">
        {avatarPhoto ? (
          <img
            src={`${UPLOADS_BASE_URL}${avatarPhoto.url}`}
            alt={strings.provider.avatarAlt(provider.displayName)}
            loading="lazy"
            className="h-[3.6rem] w-[3.6rem] flex-none rounded-full object-cover"
          />
        ) : (
          <div
            className="vg-avatar-fallback flex h-[3.6rem] w-[3.6rem] flex-none items-center justify-center rounded-full text-[1.3rem] font-bold"
            aria-hidden="true"
          >
            {initialsOf(provider.displayName)}
          </div>
        )}
        <div className="min-w-0">
          <p className="m-0 mb-[0.1rem] truncate text-[1.2rem] font-bold text-text">
            {provider.displayName}
          </p>
          <p className="m-0 mb-[0.3rem] text-[0.85rem] text-text-soft">{categoryLabel}</p>
          {provider.address && (
            <p className="m-0 text-[0.8rem] text-text-faint">{provider.address}</p>
          )}
        </div>
      </div>
      {provider.bio && (
        <p className="mt-4 text-[0.88rem] leading-[1.6] text-text-soft">{provider.bio}</p>
      )}
      {portfolio.length > 0 && (
        <div className="mt-[1.1rem] flex gap-2">
          {portfolio.map((photo, index) => (
            <img
              key={photo.id}
              src={`${UPLOADS_BASE_URL}${photo.url}`}
              alt={strings.provider.portfolioAlt(provider.displayName, faDigits(index + 1))}
              loading="lazy"
              className="aspect-square flex-1 rounded-sm border border-hair object-cover transition-[transform,border-color] duration-200 ease-(--ease) hover:-translate-y-0.5 hover:border-card-border"
            />
          ))}
        </div>
      )}
    </Card>
  );
}
