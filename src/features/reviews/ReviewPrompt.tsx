import { useState } from 'react';
import { ApiError } from '@/api/errors';
import { createReview } from '@/api/reviews';
import { StarIcon } from '@/components/icons';
import { faDigits } from '@/domain/money';
import { errorMessage, strings } from '@/lib/strings';
import { StarRating } from '@/features/reviews/StarRating';
import { Button, Callout, Card, CardTitle, Field, Textarea, cx } from '@/ui';

const MAX_COMMENT = 500;

interface ReviewPromptProps {
  reservationId: string;
  onSubmitted: () => void;
}

/**
 * "How was your appointment?" — shown on a completed booking's detail page.
 *
 * The star picker is a radiogroup rather than five buttons: these are five
 * mutually exclusive values of one input, which is what tells a screen-reader
 * user they are choosing, not pressing.
 *
 * The comment is optional and stays optional. Requiring text is how a review
 * system ends up with a handful of very angry reviews and nothing else — the
 * people with a mild opinion simply do not write, and the rating is the part
 * that carries the signal.
 */
export function ReviewPrompt({ reservationId, onSubmitted }: ReviewPromptProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit() {
    if (rating === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      await createReview(reservationId, {
        rating,
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      });
      setDone(true);
      onSubmitted();
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Card>
        <Callout tone="accent" title={strings.reviews.yourReview}>
          <span className="flex items-center gap-2">
            <StarRating value={rating} />
            {strings.reviews.submitted}
          </span>
        </Callout>
      </Card>
    );
  }

  return (
    <Card>
      <CardTitle>{strings.reviews.promptTitle}</CardTitle>
      <p className="vg-card__body">{strings.reviews.promptBody}</p>

      <div
        role="radiogroup"
        aria-label={strings.reviews.rateLabel}
        className="flex items-center gap-1"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const selected = star === rating;
          const lit = star <= rating;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={strings.reviews.starLabel(faDigits(star))}
              disabled={busy}
              onClick={() => setRating(star)}
              className={cx(
                'rounded-sm p-1 transition-transform duration-150 ease-(--ease)',
                'hover:scale-110 active:scale-95',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                lit ? 'text-accent' : 'text-inactive-line',
              )}
            >
              <StarIcon
                className="h-7 w-7"
                fill={lit ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <Field
        label={strings.reviews.commentLabel}
        hint={`${faDigits(comment.length)} / ${faDigits(MAX_COMMENT)}`}
        error={error ?? undefined}
      >
        {(props) => (
          <Textarea
            {...props}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={strings.reviews.commentPlaceholder}
            maxLength={MAX_COMMENT}
            rows={3}
            disabled={busy}
          />
        )}
      </Field>

      <Button
        variant="primary"
        block
        busy={busy}
        // Disabled until a star is chosen: the rating is the required part,
        // and a submit that fails validation server-side would be a worse way
        // to say so.
        disabled={rating === 0}
        onClick={() => void submit()}
      >
        {busy ? strings.reviews.submitting : strings.reviews.submit}
      </Button>
    </Card>
  );
}
