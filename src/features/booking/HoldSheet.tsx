import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { Spinner } from '@/components/Spinner';
import { formatCountdown, formatDuration, formatToman } from '@/lib/format';
import { jalaliDayLabel, tehranDateOf, tehranTimeLabel } from '@/lib/time';
import { strings } from '@/lib/strings';

export interface ActiveHoldSummary {
  id: string;
  expiresAt: string | null;
  startTime: Date;
  totalDurationMin: number;
  totalPriceRial: number;
  serviceNames: string[];
}

interface HoldSheetProps {
  open: boolean;
  hold: ActiveHoldSummary | null;
  confirming: boolean;
  cancelling: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onExpire: () => void;
}

const WARNING_THRESHOLD_MS = 120_000;

function remainingMs(expiresAt: string | null): number {
  if (!expiresAt) return Infinity;
  return Math.max(0, new Date(expiresAt).getTime() - Date.now());
}

/**
 * Reservation-hold summary + live countdown, shown from the moment a hold
 * is created until it's paid, cancelled, or lapses. Dismissing the sheet
 * any way (Escape, backdrop, ghost button) releases the hold identically —
 * there is never a state where the sheet is closed but the hold keeps
 * silently ticking with no visible affordance.
 */
export function HoldSheet({
  open,
  hold,
  confirming,
  cancelling,
  onConfirm,
  onCancel,
  onExpire,
}: HoldSheetProps) {
  // Ticks once a second purely to force a re-render; the actual remaining
  // time is always recomputed fresh from `Date.now()` below, so a
  // backgrounded/throttled interval never shows a stale value.
  const [, forceTick] = useState(0);
  const expiredFired = useRef(false);

  useEffect(() => {
    expiredFired.current = false;
    if (!open || !hold?.expiresAt) return;
    const interval = setInterval(() => forceTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [open, hold]);

  const remaining = hold ? remainingMs(hold.expiresAt) : 0;

  useEffect(() => {
    if (hold?.expiresAt && remaining === 0 && !expiredFired.current) {
      expiredFired.current = true;
      onExpire();
    }
  }, [remaining, hold, onExpire]);

  if (!hold) return null;

  const isExpired = hold.expiresAt !== null && remaining === 0;
  const isWarning = remaining <= WARNING_THRESHOLD_MS;

  return (
    <Sheet open={open} onClose={onCancel} title={strings.hold.title}>
      {isExpired ? (
        <p
          role="alert"
          className="py-2 text-center text-[0.95rem] font-bold text-reserved"
        >
          {strings.errors.HOLD_EXPIRED}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[0.9rem] text-text">
            {hold.serviceNames.join('، ')}
          </p>
          <p className="text-[0.85rem] text-text-soft">
            {jalaliDayLabel(tehranDateOf(hold.startTime))} ·{' '}
            {tehranTimeLabel(hold.startTime)}
          </p>
          <p className="text-[0.95rem] font-bold text-text [font-variant-numeric:tabular-nums]">
            {formatDuration(hold.totalDurationMin)} ·{' '}
            {formatToman(hold.totalPriceRial)}
          </p>
          {hold.expiresAt && (
            <>
              {/* Visible ticking value is hidden from SR to avoid a per-second
                  announcement; the live region below announces one milestone. */}
              <p
                role="timer"
                aria-hidden="true"
                className={[
                  'text-[0.85rem] font-bold [font-variant-numeric:tabular-nums]',
                  isWarning ? 'text-reserved' : 'text-held',
                ].join(' ')}
              >
                {strings.hold.countdownSuffix(formatCountdown(remaining))}
              </p>
              <span className="sr-only" aria-live="polite">
                {isWarning ? strings.hold.warningAnnouncement : ''}
              </span>
            </>
          )}
          <div className="mt-2 flex gap-3">
            <Button
              variant="primary"
              block
              disabled={confirming || cancelling}
              onClick={onConfirm}
              className="flex items-center justify-center gap-2"
            >
              {confirming && <Spinner size={1} />}
              {confirming ? strings.hold.payingButton : strings.hold.payButton}
            </Button>
            <Button
              variant="ghost"
              block
              disabled={confirming || cancelling}
              onClick={onCancel}
            >
              {cancelling
                ? strings.hold.cancellingButton
                : strings.hold.cancelButton}
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
