import { useState } from 'react';
import { getProviderReviews } from '@/api/reviews';
import type { ReviewResponse } from '@/api/generated';
import type { Paginated } from '@/api/types';
import { useResource } from '@/application/resource';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { faDigits } from '@/domain/money';
import { jalaliDayLabel, tehranDateOf } from '@/domain/time';
import { strings } from '@/lib/strings';
import { StarRating } from '@/features/reviews/StarRating';
import { Button, Card, CardTitle } from '@/ui';

const PAGE_SIZE = 5;

interface ReviewListProps {
  username: string;
  ratingAverage: number | null;
  ratingCount: number;
  delay?: number;
  className?: string;
}

/**
 * A provider's reviews, on their public page.
 *
 * Fetched separately from the profile and only for the first page until the
 * client asks for more: this sits below the booking controls, most visitors
 * never scroll to it, and the provider route has the app's tightest budget.
 *
 * Renders nothing at all when there are no reviews. An empty "no reviews yet"
 * card on a new provider's page advertises the absence — which is the opposite
 * of what a page trying to win a booking should do, and is why the ratings
 * placeholder that used to live in the hero was removed.
 */
export function ReviewList({
  username,
  ratingAverage,
  ratingCount,
  delay,
  className,
}: ReviewListProps) {
  const [expanded, setExpanded] = useState(false);

  const reviews = useResource<Paginated<ReviewResponse>>(
    ratingCount > 0
      ? `/public/providers/${username}/reviews?limit=${expanded ? 50 : PAGE_SIZE}`
      : null,
    () =>
      getProviderReviews(username, { limit: expanded ? 50 : PAGE_SIZE }),
    { staleMs: 5 * 60_000, enabled: ratingCount > 0 },
  );

  if (ratingCount === 0 || ratingAverage === null) return null;

  const items = reviews.data?.items ?? [];

  return (
    <Card delay={delay} className={className}>
      <CardTitle
        action={
          <span className="flex items-center gap-2">
            <StarRating value={ratingAverage} />
            <span className="text-[0.82rem] font-bold text-text [font-variant-numeric:tabular-nums]">
              {strings.reviews.outOfFive(
                faDigits(ratingAverage.toFixed(1).replace('.', '٫')),
              )}
            </span>
          </span>
        }
      >
        {strings.reviews.sectionTitle}
      </CardTitle>

      <p className="text-[0.78rem] text-text-faint">
        {strings.reviews.countLabel(faDigits(ratingCount))}
      </p>

      {reviews.isLoading && items.length === 0 ? (
        <Skeleton className="h-24 w-full rounded-md" />
      ) : items.length === 0 ? (
        <EmptyState
          title={strings.reviews.none}
          description={strings.reviews.noneHint}
        />
      ) : (
        <ul className="flex flex-col">
          {items.map((review) => (
            <li
              key={review.id}
              className="flex flex-col gap-1.5 border-b border-hair py-3 last:border-b-0"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-[0.85rem] font-semibold text-text">
                  {/* A reviewer who never set a name is not anonymous by
                      choice, but showing a blank is worse than a stand-in. */}
                  {review.clientName ?? strings.reviews.anonymous}
                </span>
                <StarRating value={review.rating} />
              </div>
              {review.comment && (
                <p className="text-[0.85rem] leading-relaxed text-text-soft">
                  {review.comment}
                </p>
              )}
              <span className="text-[0.72rem] text-text-faint">
                {jalaliDayLabel(tehranDateOf(new Date(review.createdAt)))}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!expanded && ratingCount > items.length && items.length > 0 && (
        <Button variant="ghost" block onClick={() => setExpanded(true)}>
          {strings.reviews.loadMore}
        </Button>
      )}
    </Card>
  );
}
