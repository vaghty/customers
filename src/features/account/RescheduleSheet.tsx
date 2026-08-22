import { useMemo, useState } from 'react';
import { ApiError } from '@/api/errors';
import { rescheduleReservation } from '@/api/reservations';
import { useResource } from '@/application/resource';
import type { DayAvailabilityResponse } from '@/api/types';
import { getAvailability } from '@/api/public';
import {
  Sheet,
  SheetActions,
  SheetBody,
  SheetError,
} from '@/components/Sheet';
import { Skeleton } from '@/components/Skeleton';
import {
  MAX_BOOKING_HORIZON_DAYS,
  buildDayRows,
  findFit,
} from '@/domain/availability';
import { addDays, tehranDateOf } from '@/domain/time';
import { errorMessage } from '@/lib/strings';
import { accountCopy } from '@/features/account/copy';
import { DayNav } from '@/features/provider-profile/DayNav';
import { HourGrid } from '@/features/provider-profile/HourGrid';
import { Button } from '@/ui';

interface RescheduleSheetProps {
  open: boolean;
  reservationId: string;
  providerUsername: string;
  durationMin: number;
  onClose: () => void;
  onRescheduled: () => void;
}

/**
 * Moves a confirmed booking to a new time.
 *
 * Reuses `DayNav` and `HourGrid` unchanged rather than growing a second
 * calendar. That is the whole reason those two were separated from
 * `ProviderPage` in the first place — they take rows and a selection and know
 * nothing about booking, so a second caller costs nothing.
 *
 * The server re-checks availability and re-prices, so this sends only the
 * instant. A slot that looked free here and is taken by the time the request
 * lands comes back as an error rather than a silent mis-booking.
 */
export function RescheduleSheet({
  open,
  reservationId,
  providerUsername,
  durationMin,
  onClose,
  onRescheduled,
}: RescheduleSheetProps) {
  const today = useMemo(() => tehranDateOf(new Date()), []);
  const maxDate = useMemo(
    () => addDays(today, MAX_BOOKING_HORIZON_DAYS),
    [today],
  );

  const [date, setDate] = useState(today);
  const [rowIndex, setRowIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availability = useResource<DayAvailabilityResponse>(
    open ? `/public/providers/${providerUsername}/availability?date=${date}` : null,
    () => getAvailability(providerUsername, date),
    // Zero, like the booking calendar: a stale "free" here would move a
    // confirmed appointment onto a slot someone else already holds.
    { staleMs: 0, enabled: open },
  );

  const rows = useMemo(
    () => (availability.data ? buildDayRows(availability.data, date) : []),
    [availability.data, date],
  );

  const selection = rowIndex === null ? null : { date, rowIndex };

  const startTime = useMemo(() => {
    if (rowIndex === null) return null;
    return rows.find((r) => r.index === rowIndex)?.start ?? null;
  }, [rows, rowIndex]);

  async function handleConfirm() {
    if (!startTime) {
      setError(accountCopy.rescheduleNeedTime);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await rescheduleReservation(reservationId, startTime.toISOString());
      onRescheduled();
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={accountCopy.rescheduleTitle}>
      <SheetBody>
        <p className="text-[0.9rem] text-text-soft">
          {accountCopy.rescheduleBody}
        </p>

        <DayNav
          date={date}
          minDate={today}
          maxDate={maxDate}
          onChangeDate={(next) => {
            setDate(next);
            setRowIndex(null);
          }}
        />

        {availability.isLoading || !availability.data ? (
          <Skeleton className="h-40 w-full rounded-md" />
        ) : (
          <HourGrid
            rows={rows}
            date={date}
            selection={selection}
            selectionDurationMin={durationMin}
            onSelectRow={(index) => {
              // Only offer rows the whole appointment actually fits in — the
              // grid paints a single row free without knowing how long this
              // booking is.
              const fits =
                findFit(rows, availability.data!.free, index, durationMin) ===
                index;
              setRowIndex(fits ? (rowIndex === index ? null : index) : null);
              if (!fits) setError(accountCopy.rescheduleNeedTime);
              else setError(null);
            }}
          />
        )}

        <SheetError>{error}</SheetError>

        <SheetActions>
          <Button
            variant="primary"
            block
            busy={busy}
            disabled={startTime === null}
            onClick={() => void handleConfirm()}
          >
            {busy
              ? accountCopy.rescheduleConfirming
              : accountCopy.rescheduleConfirm}
          </Button>
          <Button variant="secondary" block disabled={busy} onClick={onClose}>
            {accountCopy.rescheduleBack}
          </Button>
        </SheetActions>
      </SheetBody>
    </Sheet>
  );
}
