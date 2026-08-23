import { getMyCredibility } from '@/api/clients';
import { useResource } from '@/application/resource';
import type { CredibilityResponse } from '@/api/types';
import { Callout, Card, Tag } from '@/ui';
import { Skeleton } from '@/components/Skeleton';
import { accountCopy } from '@/features/account/copy';
import { faDigits } from '@/domain/money';
import { jalaliFullDate, tehranDateOf } from '@/domain/time';

const A = accountCopy;

/** Tier → tone. The tier is always named in words as well — see below. */
const TIER_TONE = {
  new: 'neutral',
  good: 'positive',
  watch: 'accent',
  restricted: 'negative',
  suspended: 'negative',
} as const;

/**
 * The client's own reliability record — D6-T06.
 *
 * ── WHY THIS SCREEN EXISTS ────────────────────────────────────────────────
 *
 * A raised deposit floor is the only thing on this platform that makes one
 * person pay more than another for the same haircut. Until now the client
 * could not see that it had happened, could not see why, and could not find
 * out when it ends. An unexplained higher price is indistinguishable from
 * being overcharged, and people do not file a complaint about it — they stop
 * using the product.
 *
 * ── THE THREE THINGS IT MUST SAY, IN THIS ORDER ───────────────────────────
 *
 * 1. **What your floor is**, in the same units the checkout shows.
 * 2. **What caused it** — the counts, not a score. The escalation is
 *    deliberately blunt so it can be explained; a number the client cannot
 *    check against their own memory would defeat that.
 * 3. **When it ends.** The window is rolling and the strike really does
 *    expire on its own. A penalty with a date is a rule; without one it is
 *    a punishment, and every client assumes it is permanent.
 *
 * ── AND THE NEAR-MISS WARNING ─────────────────────────────────────────────
 *
 * A client one strike below the threshold is told so explicitly, with the
 * number. That is the only moment the incentive can still work — after the
 * next no-show the message is an explanation, and before it, it is a choice.
 */
export function CredibilityPanel() {
  const { data, isLoading } = useResource<CredibilityResponse>(
    '/clients/me/credibility',
    () => getMyCredibility(),
    { staleMs: 60_000 },
  );

  if (isLoading && !data) return <Skeleton className="h-32" />;
  // Silently absent rather than an error block. This panel is supporting
  // information on an account screen; if it cannot load, the screen's actual
  // job — name, phone, sign out — is unaffected, and an error card here
  // would imply something is wrong with the account itself.
  if (!data) return null;

  const strikes = data.noShowCount + data.lateCancelCount;
  const clean = strikes === 0;
  const remainingToFloor = data.strikesToMaxFloor - data.noShowCount;

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{A.credibilityTitle}</h2>
        {/* Named in words inside the tag — the tone is emphasis, never the
            message. */}
        <Tag tone={TIER_TONE[data.tier]}>
          {A.credibilityTier[data.tier] ?? data.tier}
        </Tag>
      </div>

      {clean ? (
        <div className="mt-2 flex flex-col gap-1">
          <p className="text-sm font-medium">{A.credibilityCleanTitle}</p>
          <p className="text-sm text-text-soft">{A.credibilityCleanBody}</p>
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-sm">
            {data.minDepositBp > 0
              ? A.credibilityFloorRaised(
                  `${faDigits(Math.round(data.minDepositBp / 100))}٪`,
                )
              : A.credibilityNoFloor}
          </p>

          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-soft">
            {data.noShowCount > 0 && (
              <li>{A.credibilityNoShows(faDigits(data.noShowCount))}</li>
            )}
            {data.lateCancelCount > 0 && (
              <li>{A.credibilityLateCancels(faDigits(data.lateCancelCount))}</li>
            )}
            {data.completedCount > 0 && (
              <li>{A.credibilityCompleted(faDigits(data.completedCount))}</li>
            )}
          </ul>

          <p className="text-xs text-text-faint">
            {A.credibilityWindow(faDigits(data.windowDays))}
          </p>

          {/* The near-miss warning: only while it is still avoidable. */}
          {data.minDepositBp === 0 && remainingToFloor > 0 && (
            <Callout tone="neutral">
              {A.credibilityOneMoreStrike(faDigits(remainingToFloor))}
            </Callout>
          )}

          {data.restoresAt && (
            <Callout tone="accent">
              {A.credibilityRestoresAt(
                jalaliFullDate(tehranDateOf(new Date(data.restoresAt))),
              )}
            </Callout>
          )}

          {data.tier === 'suspended' && (
            <Callout tone="negative">{A.credibilitySuspended}</Callout>
          )}
        </div>
      )}
    </Card>
  );
}
