import { StarIcon } from '@/components/icons';
import { faDigits } from '@/domain/money';
import { strings } from '@/lib/strings';
import { cx } from '@/ui';

interface StarRatingProps {
  /** 1–5. Fractional averages are rounded for the filled count. */
  value: number;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Five stars, filled to the rating.
 *
 * The stars themselves are `aria-hidden` and the value is announced once as
 * text. A screen-reader user hearing "star star star star star" learns
 * nothing; «امتیاز ۴ از ۵» is the same information in one phrase, and it also
 * survives being read out of visual order.
 *
 * Filled vs empty is carried by the FILL, not by colour alone — the icon set
 * is stroke-only by default, so a filled star is a genuinely different shape
 * and stays legible without colour vision.
 */
export function StarRating({ value, size = 'sm', className }: StarRatingProps) {
  const filled = Math.round(value);
  const dimension = size === 'md' ? 'h-5 w-5' : 'h-3.5 w-3.5';

  return (
    <span
      className={cx('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={strings.reviews.ratingAria(faDigits(filled))}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = star <= filled;
        return (
          <StarIcon
            key={star}
            aria-hidden="true"
            fill={isFilled ? 'currentColor' : 'none'}
            className={cx(
              dimension,
              isFilled ? 'text-accent' : 'text-inactive-line',
            )}
          />
        );
      })}
    </span>
  );
}
