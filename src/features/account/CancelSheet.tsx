import {
  Sheet,
  SheetActions,
  SheetBody,
  SheetError,
} from '@/components/Sheet';
import { Skeleton } from '@/components/Skeleton';
import { getCancellationPreview } from '@/api/reservations';
import { useResource } from '@/application/resource';
import { ApiError } from '@/api/errors';
import type { CancellationPreviewResponse } from '@/api/types';
import { Button, Callout, MoneyBreakdown, type MoneyLine } from '@/ui';
import { faDigits } from '@/domain/money';
import { errorMessage, strings } from '@/lib/strings';
import { accountCopy } from '@/features/account/copy';

interface CancelSheetProps {
  /** The reservation being cancelled, or null when the sheet is closed. */
  reservationId: string | null;
  busy: boolean;
  actionError?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

const TIER_TITLE: Record<CancellationPreviewResponse['tier'], string> = {
  free: strings.money.cancelTierFree,
  partial: strings.money.cancelTierPartial,
  full: strings.money.cancelTierFull,
  // A no-show is not something the client cancels into; it is recorded for
  // them. It appears here only if the sheet is somehow opened on one, and
  // saying "full penalty" is the honest description of what has happened.
  no_show: strings.money.cancelTierFull,
};

/**
 * Builds the lines a client should see before agreeing to cancel.
 *
 * Pure and exported so the arithmetic that decides what someone is charged is
 * unit-tested rather than eyeballed in a sheet.
 */
export function cancellationLines(
  preview: CancellationPreviewResponse,
): MoneyLine[] {
  return [
    {
      label: strings.money.cancelPenalty,
      rial: preview.penaltyRial,
      kind: 'debit',
    },
    {
      label: strings.money.cancelGuaranteeRefund,
      rial: preview.guaranteeFeeRefundRial,
      kind: 'credit',
    },
    {
      label: strings.money.cancelRefund,
      rial: preview.refundRial + preview.guaranteeFeeRefundRial,
      kind: 'total',
      // A zero refund is the most important case to state out loud: it is the
      // one where the client is about to lose the whole deposit.
      hideWhenZero: false,
    },
  ];
}

/**
 * Priced cancellation confirmation.
 *
 * Replaces a generic «آیا مطمئن هستید؟» with the actual consequence: which
 * tier applies, what is forfeited, what comes back, and how long the current
 * price lasts. The urgency line is only shown when there genuinely is a
 * deadline — `hoursUntilNextTier` is null in the final tier, and inventing a
 * countdown there would be a dark pattern.
 */
export function CancelSheet({
  reservationId,
  busy,
  actionError,
  onConfirm,
  onClose,
}: CancelSheetProps) {
  const preview = useResource<CancellationPreviewResponse>(
    reservationId ? `/reservations/${reservationId}/cancellation-preview` : null,
    () => getCancellationPreview(reservationId as string),
    // Always fresh: the tier is a function of how long until the appointment,
    // so a preview cached even a few minutes ago can quote the wrong price.
    { staleMs: 0 },
  );

  const data = preview.data;

  return (
    <Sheet
      open={reservationId !== null}
      onClose={onClose}
      title={accountCopy.cancelSheetTitle}
    >
      <SheetBody>
        {preview.isLoading || (!data && !preview.error) ? (
          <Skeleton className="h-32 w-full rounded-md" />
        ) : preview.error ? (
          <Callout tone="negative" title={strings.money.cancelPreviewFailed}>
            {errorMessage(
              preview.error instanceof ApiError ? preview.error.code : 'UNKNOWN',
            )}
          </Callout>
        ) : data ? (
          <>
            <p className="text-[0.95rem] font-bold text-text">
              {TIER_TITLE[data.tier]}
            </p>

            <MoneyBreakdown
              lines={cancellationLines(data)}
              note={
                data.refundRial + data.guaranteeFeeRefundRial === 0
                  ? strings.money.cancelNoRefundNote
                  : strings.money.walletExplainer
              }
            />

            {/* Only when there is a real deadline. `hoursUntilNextTier` is
                null once the final tier is reached — no countdown is honest
                there, and showing one would be manufacturing pressure. */}
            {data.hoursUntilNextTier !== null && (
              <Callout tone="accent">
                {data.tier === 'free'
                  ? strings.money.cancelFreeUntil(
                      faDigits(Math.floor(data.hoursUntilNextTier)),
                    )
                  : strings.money.cancelTierChangesIn(
                      faDigits(Math.floor(data.hoursUntilNextTier)),
                    )}
              </Callout>
            )}
          </>
        ) : null}

        <SheetError>{actionError}</SheetError>

        <SheetActions>
          <Button
            variant="danger"
            block
            busy={busy}
            // Cancelling without a priced preview is exactly the thing this
            // sheet exists to prevent, so the action waits for one.
            disabled={!data?.cancellable}
            onClick={onConfirm}
          >
            {busy
              ? accountCopy.cancelSheetConfirming
              : accountCopy.cancelSheetConfirm}
          </Button>
          <Button variant="secondary" block disabled={busy} onClick={onClose}>
            {accountCopy.cancelSheetBack}
          </Button>
        </SheetActions>
      </SheetBody>
    </Sheet>
  );
}
