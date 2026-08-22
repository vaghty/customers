/**
 * The booking state machine — pure, and deliberately free of React.
 *
 * WHY THIS EXISTS
 * ---------------
 * `ProviderPage` used to carry twelve `useState` calls, five of which were
 * booleans describing the same one thing from different angles: `creatingHold`,
 * `confirmingHold`, `cancellingHold`, `otpOpen`, and `activeHold !== null`.
 * Nothing stopped them contradicting each other. `creatingHold && cancellingHold`
 * was representable and meaningless; so was a null `activeHold` with
 * `confirmingHold` true. The legal transitions existed only as the order in
 * which the handlers happened to be written.
 *
 * Here they are a single `phase`, so the illegal combinations cannot be spelled.
 * The booleans the UI still wants are derived (see `derive`), never stored — a
 * derived value cannot drift from the thing it describes.
 *
 * It is also a plain reducer over plain data, which means every transition is
 * testable without rendering anything. That is the point of the file, not a
 * side benefit: this is the app's revenue path, and it was previously only
 * reachable by driving a component.
 *
 * WHY IT SITS IN features/ RATHER THAN domain/
 * ---------------------------------------------
 * It is pure and it is unit-tested, which are domain/ traits — but domain/ in
 * this codebase is deliberately DTO-free (there is a lint rule saying so), and
 * a hold carries the server's priced `money` object verbatim. Copying that
 * shape into domain/ to satisfy the rule would create a second definition of
 * the one thing in this app that must never have two definitions. So it lives
 * beside the feature it belongs to, and stays pure anyway.
 *
 * WHAT LIVES HERE AND WHAT DOES NOT
 * ---------------------------------
 * Here: what the booking IS at any moment.
 * Not here: anything that talks to the network, reads the clock, or needs the
 * current availability snapshot to decide. Those live in the hooks that own the
 * effects, and they reach a decision and then dispatch it. `serviceToggled`
 * carrying a `keepSelection` flag is the clearest case — whether a slot still
 * fits after the basket changes depends on live availability, which this file
 * must not know about.
 */
import type { ReservationMoneyResponse } from '@/api/types';

/** A chosen slot, qualified by the day it was chosen on. */
export interface Selection {
  date: string;
  rowIndex: number;
}

/**
 * A jump to the next free slot, waiting on its target day's availability.
 *
 * `attemptsLeft` bounds the cross-day walk. See MAX_JUMP_DAY_ADVANCES.
 */
export interface PendingJump {
  targetDate: string;
  anchorTime: string;
  duration: number;
  attemptsLeft: number;
}

/** A live hold, plus where it sits on the grid so the row can be painted. */
export interface ActiveHold {
  id: string;
  expiresAt: string | null;
  startTime: Date;
  totalDurationMin: number;
  totalPriceRial: number;
  serviceNames: string[];
  money: ReservationMoneyResponse;
  date: string;
  rowIndex: number;
  rowSpan: number;
}

/**
 * Where the booking is. One value, so two of them can never be true at once.
 *
 *   browsing       nothing in flight; the page is a calendar
 *   authenticating the OTP sheet is open, because a hold needs a client
 *   creating       POST /reservations is in flight
 *   held           a hold exists and its sheet is open
 *   confirming     POST /confirm is in flight; a gateway redirect follows
 *   releasing      DELETE is in flight
 *
 * `authenticating` and `creating` are sequential rather than concurrent — the
 * OTP sheet closes before the hold request starts — which is exactly why one
 * enum can carry both.
 */
export type BookingPhase =
  | 'browsing'
  | 'authenticating'
  | 'creating'
  | 'held'
  | 'confirming'
  | 'releasing';

export interface BookingState {
  /** The calendar day on screen, as a Tehran-local YYYY-MM-DD. */
  date: string;
  selectedServiceIds: Set<string>;
  selection: Selection | null;
  pendingJump: PendingJump | null;
  /** A jump is in progress — covers both the request and the resolution. */
  jumping: boolean;
  phase: BookingPhase;
  hold: ActiveHold | null;
}

export type BookingAction =
  | { type: 'dateChanged'; date: string }
  /**
   * `keepSelection` is decided by the caller against live availability: a
   * bigger basket may no longer fit in the slot that was chosen for a smaller
   * one. This file cannot work that out and must not pretend to.
   */
  | { type: 'serviceToggled'; serviceId: string; keepSelection: boolean }
  | { type: 'rowSelected'; rowIndex: number }
  | { type: 'selectionInvalidated' }
  | { type: 'jumpStarted' }
  | { type: 'jumpTargeted'; jump: PendingJump }
  | { type: 'jumpLanded'; rowIndex: number }
  | { type: 'jumpAdvanced'; date: string }
  | { type: 'jumpAbandoned' }
  | { type: 'authRequested' }
  | { type: 'authDismissed' }
  | { type: 'holdRequested' }
  | { type: 'holdCreated'; hold: ActiveHold }
  | { type: 'holdRejected' }
  | { type: 'confirmRequested' }
  | { type: 'confirmRejected' }
  | { type: 'releaseRequested' }
  /** The hold is gone — released, expired, or confirmed away to the gateway. */
  | { type: 'holdEnded' };

export function initialBookingState(today: string): BookingState {
  return {
    date: today,
    selectedServiceIds: new Set(),
    selection: null,
    pendingJump: null,
    jumping: false,
    phase: 'browsing',
    hold: null,
  };
}

function toggle(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function bookingReducer(
  state: BookingState,
  action: BookingAction,
): BookingState {
  switch (action.type) {
    case 'dateChanged':
      // Changing day always drops the selection: a row index means nothing
      // across days, and carrying one over is how a booking lands on the
      // right time on the wrong date.
      return { ...state, date: action.date, selection: null };

    case 'serviceToggled':
      return {
        ...state,
        selectedServiceIds: toggle(state.selectedServiceIds, action.serviceId),
        selection: action.keepSelection ? state.selection : null,
      };

    case 'rowSelected':
      return {
        ...state,
        selection:
          state.selection?.rowIndex === action.rowIndex
            ? null
            : { date: state.date, rowIndex: action.rowIndex },
      };

    case 'selectionInvalidated':
      return { ...state, selection: null };

    case 'jumpStarted':
      return { ...state, jumping: true };

    case 'jumpTargeted':
      // The selection goes now rather than when the jump lands, so the reserve
      // bar reads "pick a time" during the flight instead of advertising a
      // slot on a day that is already being navigated away from.
      return {
        ...state,
        selection: null,
        pendingJump: action.jump,
        date: action.jump.targetDate,
      };

    case 'jumpLanded':
      return {
        ...state,
        selection: { date: state.date, rowIndex: action.rowIndex },
        pendingJump: null,
        jumping: false,
      };

    case 'jumpAdvanced':
      return state.pendingJump === null
        ? state
        : {
            ...state,
            date: action.date,
            pendingJump: {
              ...state.pendingJump,
              targetDate: action.date,
              attemptsLeft: state.pendingJump.attemptsLeft - 1,
            },
          };

    case 'jumpAbandoned':
      return { ...state, pendingJump: null, jumping: false };

    case 'authRequested':
      return { ...state, phase: 'authenticating' };

    case 'authDismissed':
      return { ...state, phase: 'browsing' };

    case 'holdRequested':
      return { ...state, phase: 'creating' };

    case 'holdCreated':
      // Selection is cleared here for the same reason as on a jump: the row's
      // colour now comes from the hold's own override, and leaving a selection
      // behind would paint the same rows twice from two sources.
      return { ...state, phase: 'held', hold: action.hold, selection: null };

    case 'holdRejected':
      return { ...state, phase: 'browsing' };

    case 'confirmRequested':
      return state.phase === 'held' ? { ...state, phase: 'confirming' } : state;

    case 'confirmRejected':
      // Back to `held`, not `browsing`: a declined confirmation leaves the
      // hold alive and its sheet open, and the client may simply try again.
      return state.hold === null
        ? { ...state, phase: 'browsing' }
        : { ...state, phase: 'held' };

    case 'releaseRequested':
      return { ...state, phase: 'releasing' };

    case 'holdEnded':
      return { ...state, phase: 'browsing', hold: null };

    default: {
      // Exhaustiveness: adding an action without handling it fails to compile
      // rather than silently falling through to the current state.
      const never: never = action;
      return never;
    }
  }
}

/**
 * The booleans the UI actually renders, derived rather than stored.
 *
 * Every one of these was its own `useState` before. Deriving them is what
 * makes "creating and cancelling at the same time" unrepresentable instead of
 * merely unlikely.
 */
export function derive(state: BookingState) {
  return {
    otpOpen: state.phase === 'authenticating',
    creatingHold: state.phase === 'creating',
    confirmingHold: state.phase === 'confirming',
    cancellingHold: state.phase === 'releasing',
    /** A hold request is in flight or done — used to lock the deposit slider. */
    holdInFlight: state.phase === 'creating' || state.phase === 'held',
  };
}

/** The selection, but only when it belongs to the day on screen. */
export function selectionOnScreen(state: BookingState): Selection | null {
  return state.selection && state.selection.date === state.date
    ? state.selection
    : null;
}

/** The hold's painted row range, when the hold is on the day being viewed. */
export function heldRangeFor(
  state: BookingState,
): { fromIndex: number; toIndex: number } | null {
  const { hold } = state;
  if (!hold || hold.date !== state.date) return null;
  return { fromIndex: hold.rowIndex, toIndex: hold.rowIndex + hold.rowSpan };
}
