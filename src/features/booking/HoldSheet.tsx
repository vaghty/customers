import { useEffect, useRef, useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { Spinner } from '@/components/Spinner';
import { Button, MoneyBreakdown, type MoneyLine } from '@/ui';
import type { ReservationMoneyResponse } from '@/api/types';
import {
  faDigits,
  formatCountdown,
  formatDuration,
  formatToman,
} from '@/domain/money';
import { jalaliDayLabel, tehranDateOf, tehranTimeLabel } from '@/domain/time';
import { strings } from '@/lib/strings';

export interface ActiveHoldSummary {
  id: string;
  expiresAt: string | null;
  startTime: Date;
  totalDurationMin: number;
  totalPriceRial: number;
  serviceNames: string[];
  /**
   * The priced breakdown the server returned with the hold.
   *
   * Not optional, and not reconstructed from `totalPriceRial`: the amount the
   * gateway will charge is `money.payableNowRial`, which is the deposit plus
   * the guarantee fee and is **not** the service price. A checkout sheet that
   * shows the service price as the payable amount is telling the client they
   * are about to be charged three times what they will actually be charged.
   */
  money: ReservationMoneyResponse;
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

/** Basis points → a Persian percentage, e.g. 3000 → «۳۰٪». */
function bpLabel(bp: number): string {
  return `${faDigits(Math.round(bp / 100))}٪`;
}

/**
 * Turns the server's money object into the lines the client should see.
 *
 * Kept as a pure function, and separate from the component, because it is the
 * one piece of this screen with a right and a wrong answer — and it is
 * unit-tested against the four shapes a real booking takes: floor deposit,
 * deposit above the floor, fully prepaid, and free.
 */
export function checkoutLines(money: ReservationMoneyResponse): MoneyLine[] {
  return [
    { label: strings.money.servicePrice, rial: money.totalPriceRial },
    {
      label: strings.money.depositWithRate(bpLabel(money.depositFloorBp)),
      rial: money.depositRial,
    },
    {
      label: strings.money.guaranteeFee,
      rial: money.guaranteeFeeRial,
    },
    // Only present when credit was actually applied. The server decides that,
    // not the client, so this reads the response rather than the request.
    ...(money.walletAppliedRial > 0
      ? [
          {
            label: strings.money.walletPayLine,
            rial: -money.walletAppliedRial,
            kind: 'credit' as const,
          },
        ]
      : []),
    {
      label: strings.money.payableNow,
      rial: money.payableNowRial - money.walletAppliedRial,
      kind: 'total',
      // Shown even at zero: a free booking's checkout still has to state that
      // the total is zero, or the sheet reads as though it failed to load.
      hideWhenZero: false,
    },
  ];
}

/**
 * Reservation-hold summary, live countdown, and the priced checkout.
 *
 * Dismissing the sheet any way (Escape, backdrop, ghost button) releases the
 * hold identically — there is never a state where the sheet is closed but the
 * hold keeps silently ticking with no visible affordance.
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
  const { money } = hold;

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
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-[0.9rem] text-text">
              {hold.serviceNames.join('، ')}
            </p>
            <p className="text-[0.85rem] text-text-soft">
              {jalaliDayLabel(tehranDateOf(hold.startTime))} ·{' '}
              {tehranTimeLabel(hold.startTime)} ·{' '}
              {formatDuration(hold.totalDurationMin)}
            </p>
          </div>

          <MoneyBreakdown
            lines={checkoutLines(money)}
            note={
              money.remainderRial > 0
                ? strings.money.remainderNote(formatToman(money.remainderRial))
                : strings.money.fullyPrepaidNote
            }
          />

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

          <div className="flex gap-3">
            <Button
              variant="primary"
              block
              busy={confirming}
              disabled={cancelling}
              onClick={onConfirm}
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
