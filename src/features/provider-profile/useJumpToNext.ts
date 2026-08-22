import { useCallback, useEffect } from 'react';
import { ApiError } from '@/api/errors';
import { getNextAvailable } from '@/api/public';
import type { DayAvailabilityResponse } from '@/api/types';
import {
  buildDayRows,
  findFit,
  rowIndexForInstant,
} from '@/domain/availability';
import type { BookingAction, BookingState } from '@/features/provider-profile/bookingMachine';
import { addDays, tehranDateOf } from '@/domain/time';
import { errorMessage, strings } from '@/lib/strings';
import type { ToastTone } from '@/lib/useToast';

/**
 * How many days the jump may walk forward when the slot the server named
 * cannot be placed on the grid.
 *
 * Was 7, which turned a single unplaceable answer into a silent skip of up to
 * a week — the symptom being "next available" landing two or three days past a
 * slot that was bookable today. The server now snaps its answer to the same
 * 30-minute grid this page renders, so a miss means a genuine race (someone
 * booked it in between), and one retry covers that. Anything beyond one is
 * the client second-guessing the server, which is how the days got skipped.
 */
export const MAX_JUMP_DAY_ADVANCES = 1;

interface Args {
  username: string;
  state: BookingState;
  dispatch: (action: BookingAction) => void;
  availability: DayAvailabilityResponse | null;
  availabilityLoading: boolean;
  availabilityError: ApiError | null;
  effectiveDurationMin: number;
  showToast: (message: string, tone?: ToastTone) => void;
}

/**
 * "Jump to the next free slot" — a two-part operation, which is why it needs
 * its own hook rather than a handler.
 *
 * Part one asks the server for an instant. Part two cannot run until that
 * instant's DAY has loaded its availability, because the answer has to be
 * placed on a grid this page has not fetched yet. So the request records a
 * pending jump and changes the date; the effect below resolves it once the new
 * day's data lands.
 */
export function useJumpToNext({
  username,
  state,
  dispatch,
  availability,
  availabilityLoading,
  availabilityError,
  effectiveDurationMin,
  showToast,
}: Args) {
  const { jumping, pendingJump, date } = state;

  const jump = useCallback(async () => {
    if (jumping) return;
    dispatch({ type: 'jumpStarted' });
    try {
      const result = await getNextAvailable(username, effectiveDurationMin);
      if (result.startTime === null) {
        showToast(strings.booking.jumpNoSlotFound, 'error');
        dispatch({ type: 'jumpAbandoned' });
        return;
      }
      dispatch({
        type: 'jumpTargeted',
        jump: {
          targetDate: tehranDateOf(new Date(result.startTime)),
          anchorTime: result.startTime,
          duration: effectiveDurationMin,
          attemptsLeft: MAX_JUMP_DAY_ADVANCES,
        },
      });
    } catch (err) {
      showToast(
        errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'),
        'error',
      );
      dispatch({ type: 'jumpAbandoned' });
    }
  }, [jumping, dispatch, username, effectiveDurationMin, showToast]);

  useEffect(() => {
    if (!pendingJump) return;

    if (availabilityError && !availability) {
      const error = availabilityError;
      queueMicrotask(() => {
        showToast(errorMessage(error.code), 'error');
        dispatch({ type: 'jumpAbandoned' });
      });
      return;
    }

    if (!availability || availabilityLoading) return;
    if (date !== pendingJump.targetDate) return;
    const snapshot = availability;

    queueMicrotask(() => {
      const freshRows = buildDayRows(snapshot, date);
      const anchorIndex = rowIndexForInstant(
        freshRows,
        new Date(pendingJump.anchorTime),
      );
      // Anchor at the instant the server named; fall back to scanning the whole
      // day only if that exact row cannot take the basket.
      let fit =
        anchorIndex >= 0
          ? findFit(freshRows, snapshot.free, anchorIndex, pendingJump.duration)
          : null;
      if (fit === null) {
        fit = findFit(freshRows, snapshot.free, 0, pendingJump.duration);
      }

      if (fit !== null) {
        dispatch({ type: 'jumpLanded', rowIndex: fit });
        return;
      }

      if (pendingJump.attemptsLeft <= 0) {
        showToast(strings.booking.jumpNoSlotFound, 'error');
        dispatch({ type: 'jumpAbandoned' });
        return;
      }

      dispatch({ type: 'jumpAdvanced', date: addDays(date, 1) });
    });
  }, [
    availability,
    availabilityLoading,
    availabilityError,
    date,
    pendingJump,
    dispatch,
    showToast,
  ]);

  return { jump };
}
