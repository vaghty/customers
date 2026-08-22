import { useCallback, useMemo } from 'react';
import type { DayAvailabilityResponse, PublicService } from '@/api/types';
import { buildDayRows, findFit } from '@/domain/availability';
import {
  derive,
  heldRangeFor,
  selectionOnScreen,
  type BookingAction,
  type BookingState,
} from '@/features/provider-profile/bookingMachine';
import { strings } from '@/lib/strings';
import type { ToastTone } from '@/lib/useToast';

/** A slot still needs a length to be tested against when the basket is empty. */
export const DEFAULT_DURATION_MIN = 30;

interface Args {
  state: BookingState;
  dispatch: (action: BookingAction) => void;
  services: PublicService[];
  availability: DayAvailabilityResponse | null;
  showToast: (message: string, tone?: ToastTone) => void;
}

/**
 * Everything the page derives from the booking state plus the current day's
 * availability — the basket totals, the rendered rows, the resolved start time
 * — and the one handler that needs both to make a decision.
 *
 * Takes `state`/`dispatch` rather than owning the reducer, because of a real
 * ordering constraint: availability is fetched for `state.date`, so the reducer
 * has to exist before the fetch, and this hook has to run after it. The page
 * holds the `useReducer` for exactly that reason and for no other.
 */
export function useBookingSelection({
  state,
  dispatch,
  services,
  availability,
  showToast,
}: Args) {
  const selectedServices = useMemo(
    () => services.filter((s) => state.selectedServiceIds.has(s.id)),
    [services, state.selectedServiceIds],
  );

  const totalDurationMin = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMin, 0),
    [selectedServices],
  );

  const totalPriceRial = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.priceRial, 0),
    [selectedServices],
  );

  const effectiveDurationMin = totalDurationMin || DEFAULT_DURATION_MIN;

  const rows = useMemo(
    () => (availability ? buildDayRows(availability, state.date) : []),
    [availability, state.date],
  );

  const selection = selectionOnScreen(state);

  const selectedStartTime = useMemo(() => {
    if (!selection) return null;
    // Look up by the absolute `.index` field — the rows array does not start
    // at position 0, it starts at the provider's opening row.
    return rows.find((r) => r.index === selection.rowIndex)?.start ?? null;
  }, [selection, rows]);

  /**
   * Toggling a service can invalidate the chosen slot, and only live
   * availability can say whether it did — so the fit is computed here and the
   * verdict handed to the reducer as a flag. This is the seam that keeps
   * `bookingReducer` pure.
   */
  const toggleService = useCallback(
    (serviceId: string) => {
      const current = selectionOnScreen(state);
      let keepSelection = true;

      if (current && availability) {
        const nextIds = new Set(state.selectedServiceIds);
        if (nextIds.has(serviceId)) nextIds.delete(serviceId);
        else nextIds.add(serviceId);

        const nextDuration =
          services
            .filter((s) => nextIds.has(s.id))
            .reduce((sum, s) => sum + s.durationMin, 0) || DEFAULT_DURATION_MIN;

        keepSelection =
          findFit(rows, availability.free, current.rowIndex, nextDuration) ===
          current.rowIndex;

        if (!keepSelection) {
          showToast(strings.booking.selectionClearedDuration, 'error');
        }
      }

      dispatch({ type: 'serviceToggled', serviceId, keepSelection });
    },
    [state, availability, services, rows, showToast, dispatch],
  );

  return {
    flags: derive(state),
    selection,
    heldRange: heldRangeFor(state),
    rows,
    selectedServices,
    totalDurationMin,
    totalPriceRial,
    effectiveDurationMin,
    selectedStartTime,
    toggleService,
    setDate: useCallback(
      (date: string) => dispatch({ type: 'dateChanged', date }),
      [dispatch],
    ),
    selectRow: useCallback(
      (rowIndex: number) => dispatch({ type: 'rowSelected', rowIndex }),
      [dispatch],
    ),
    dismissAuth: useCallback(() => dispatch({ type: 'authDismissed' }), [dispatch]),
  };
}
