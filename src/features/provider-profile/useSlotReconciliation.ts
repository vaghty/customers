import { useEffect } from 'react';
import type { DayAvailabilityResponse } from '@/api/types';
import { buildDayRows, findFit } from '@/domain/availability';
import type { BookingAction, BookingState } from '@/features/provider-profile/bookingMachine';
import { strings } from '@/lib/strings';
import type { ToastTone } from '@/lib/useToast';

interface Args {
  state: BookingState;
  dispatch: (action: BookingAction) => void;
  availability: DayAvailabilityResponse | null;
  effectiveDurationMin: number;
  showToast: (message: string, tone?: ToastTone) => void;
}

/**
 * Drops a selection that a background availability refresh has invalidated.
 *
 * The calendar polls every 20 s. Between one poll and the next, the row the
 * client is looking at can be taken by someone else — and until this effect
 * runs, the reserve bar still offers it, so the client taps «رزرو» and gets a
 * SLOT_UNAVAILABLE they had no warning of. Clearing it here turns a rejected
 * booking into a visible "that time just went" a few seconds earlier.
 *
 * Deferred a microtask so the state update is not synchronous within the effect
 * body, which would cascade a re-render on every poll tick.
 */
export function useSlotReconciliation({
  state,
  dispatch,
  availability,
  effectiveDurationMin,
  showToast,
}: Args) {
  const { selection, date } = state;

  useEffect(() => {
    if (!availability || !selection || selection.date !== date) return;
    const snapshot = availability;

    queueMicrotask(() => {
      const freshRows = buildDayRows(snapshot, date);
      const row = freshRows.find((r) => r.index === selection.rowIndex);
      // Both conditions matter. The row can still be `free` while the basket
      // no longer fits beside it, because a neighbouring row went busy.
      const stillFits =
        row?.state === 'free' &&
        findFit(
          freshRows,
          snapshot.free,
          selection.rowIndex,
          effectiveDurationMin,
        ) === selection.rowIndex;

      if (!stillFits) {
        dispatch({ type: 'selectionInvalidated' });
        showToast(strings.booking.selectionClearedTaken, 'error');
      }
    });
  }, [availability, date, effectiveDurationMin, selection, dispatch, showToast]);
}
