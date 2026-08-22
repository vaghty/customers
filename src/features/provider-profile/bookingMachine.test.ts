import { describe, expect, it } from 'vitest';
import {
  bookingReducer,
  derive,
  heldRangeFor,
  initialBookingState,
  selectionOnScreen,
  type ActiveHold,
  type BookingAction,
  type BookingState,
} from '@/features/provider-profile/bookingMachine';

const TODAY = '2026-08-22';
const TOMORROW = '2026-08-23';

function run(state: BookingState, ...actions: BookingAction[]): BookingState {
  return actions.reduce(bookingReducer, state);
}

const fresh = () => initialBookingState(TODAY);

const HOLD: ActiveHold = {
  id: 'r1',
  expiresAt: '2026-08-22T10:10:00.000Z',
  startTime: new Date('2026-08-22T10:00:00.000Z'),
  totalDurationMin: 60,
  totalPriceRial: 5_000_000,
  serviceNames: ['اصلاح مو'],
  money: {
    totalPriceRial: 5_000_000,
    depositRial: 1_500_000,
    guaranteeFeeRial: 500_000,
    payableNowRial: 2_000_000,
    remainderRial: 3_000_000,
    depositFloorBp: 3000,
  } as ActiveHold['money'],
  date: TODAY,
  rowIndex: 20,
  rowSpan: 2,
};

describe('bookingReducer — the states that used to be representable', () => {
  it('cannot be creating and releasing at once', () => {
    const s = run(fresh(), { type: 'holdRequested' }, { type: 'releaseRequested' });
    const d = derive(s);
    expect([d.creatingHold, d.cancellingHold].filter(Boolean)).toHaveLength(1);
  });

  it('never reports confirming without a hold to confirm', () => {
    // The old code let `confirmingHold` be set independently of `activeHold`.
    const s = run(fresh(), { type: 'confirmRequested' });
    expect(derive(s).confirmingHold).toBe(false);
    expect(s.hold).toBeNull();
  });

  it('never raises two in-flight flags at once across a full booking', () => {
    // At most one, not exactly one: `held` deliberately raises none of these.
    // The hold sheet is driven by `hold !== null`, so a resting hold is not an
    // operation in flight — which is the distinction the old five booleans
    // could not express.
    let s = fresh();
    const seen: string[] = [];
    for (const action of [
      { type: 'authRequested' },
      { type: 'holdRequested' },
      { type: 'holdCreated', hold: HOLD },
      { type: 'confirmRequested' },
    ] as BookingAction[]) {
      s = bookingReducer(s, action);
      const d = derive(s);
      const active = [d.otpOpen, d.creatingHold, d.confirmingHold, d.cancellingHold];
      expect(active.filter(Boolean).length).toBeLessThanOrEqual(1);
      seen.push(s.phase);
    }
    expect(seen).toEqual(['authenticating', 'creating', 'held', 'confirming']);
  });

  it('shows the hold sheet at rest, with nothing in flight', () => {
    const s = run(fresh(), { type: 'holdRequested' }, { type: 'holdCreated', hold: HOLD });
    const d = derive(s);
    expect(s.hold).not.toBeNull();
    expect([d.otpOpen, d.creatingHold, d.confirmingHold, d.cancellingHold]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe('bookingReducer — selection', () => {
  it('drops the selection when the day changes', () => {
    const s = run(fresh(), { type: 'rowSelected', rowIndex: 12 }, {
      type: 'dateChanged',
      date: TOMORROW,
    });
    expect(s.selection).toBeNull();
    expect(s.date).toBe(TOMORROW);
  });

  it('toggles a row off when it is selected again', () => {
    const s = run(fresh(), { type: 'rowSelected', rowIndex: 12 }, {
      type: 'rowSelected',
      rowIndex: 12,
    });
    expect(s.selection).toBeNull();
  });

  it('moves the selection to a different row', () => {
    const s = run(fresh(), { type: 'rowSelected', rowIndex: 12 }, {
      type: 'rowSelected',
      rowIndex: 14,
    });
    expect(s.selection).toEqual({ date: TODAY, rowIndex: 14 });
  });

  it('keeps the selection when the caller says the basket still fits', () => {
    const s = run(fresh(), { type: 'rowSelected', rowIndex: 12 }, {
      type: 'serviceToggled',
      serviceId: 's1',
      keepSelection: true,
    });
    expect(s.selection).toEqual({ date: TODAY, rowIndex: 12 });
    expect(s.selectedServiceIds.has('s1')).toBe(true);
  });

  it('drops the selection when the caller says it no longer fits', () => {
    const s = run(fresh(), { type: 'rowSelected', rowIndex: 12 }, {
      type: 'serviceToggled',
      serviceId: 's1',
      keepSelection: false,
    });
    expect(s.selection).toBeNull();
  });

  it('toggles a service back off', () => {
    const s = run(
      fresh(),
      { type: 'serviceToggled', serviceId: 's1', keepSelection: true },
      { type: 'serviceToggled', serviceId: 's1', keepSelection: true },
    );
    expect(s.selectedServiceIds.size).toBe(0);
  });

  it('hides a selection made on another day from the current screen', () => {
    const s = run(fresh(), { type: 'rowSelected', rowIndex: 12 });
    expect(selectionOnScreen(s)).not.toBeNull();
    expect(selectionOnScreen({ ...s, date: TOMORROW })).toBeNull();
  });
});

describe('bookingReducer — jump to next available', () => {
  const jump = {
    targetDate: TOMORROW,
    anchorTime: '2026-08-23T09:00:00.000Z',
    duration: 30,
    attemptsLeft: 1,
  };

  it('clears the selection the moment a target is set, not when it lands', () => {
    const s = run(fresh(), { type: 'rowSelected', rowIndex: 12 }, {
      type: 'jumpStarted',
    }, { type: 'jumpTargeted', jump });
    expect(s.selection).toBeNull();
    expect(s.date).toBe(TOMORROW);
    expect(s.jumping).toBe(true);
  });

  it('lands on a row and stops jumping', () => {
    const s = run(
      fresh(),
      { type: 'jumpStarted' },
      { type: 'jumpTargeted', jump },
      { type: 'jumpLanded', rowIndex: 18 },
    );
    expect(s.selection).toEqual({ date: TOMORROW, rowIndex: 18 });
    expect(s.pendingJump).toBeNull();
    expect(s.jumping).toBe(false);
  });

  it('spends one attempt per day advanced', () => {
    const s = run(
      fresh(),
      { type: 'jumpStarted' },
      { type: 'jumpTargeted', jump },
      { type: 'jumpAdvanced', date: '2026-08-24' },
    );
    expect(s.pendingJump?.attemptsLeft).toBe(0);
    expect(s.date).toBe('2026-08-24');
  });

  it('ignores an advance when no jump is pending', () => {
    const s = run(fresh(), { type: 'jumpAdvanced', date: TOMORROW });
    expect(s).toEqual(fresh());
  });

  it('stops jumping when abandoned', () => {
    const s = run(
      fresh(),
      { type: 'jumpStarted' },
      { type: 'jumpTargeted', jump },
      { type: 'jumpAbandoned' },
    );
    expect(s.jumping).toBe(false);
    expect(s.pendingJump).toBeNull();
  });
});

describe('bookingReducer — hold lifecycle', () => {
  it('clears the selection when the hold takes over painting the rows', () => {
    const s = run(
      fresh(),
      { type: 'rowSelected', rowIndex: 20 },
      { type: 'holdRequested' },
      { type: 'holdCreated', hold: HOLD },
    );
    expect(s.selection).toBeNull();
    expect(s.hold).toBe(HOLD);
  });

  it('returns to browsing when a hold request is rejected', () => {
    const s = run(fresh(), { type: 'holdRequested' }, { type: 'holdRejected' });
    expect(s.phase).toBe('browsing');
    expect(s.hold).toBeNull();
  });

  it('keeps the hold alive when a confirmation is declined, so it can be retried', () => {
    const s = run(
      fresh(),
      { type: 'holdRequested' },
      { type: 'holdCreated', hold: HOLD },
      { type: 'confirmRequested' },
      { type: 'confirmRejected' },
    );
    expect(s.phase).toBe('held');
    expect(s.hold).toBe(HOLD);
  });

  it('drops the hold when it ends, however it ended', () => {
    for (const ending of ['holdEnded'] as const) {
      const s = run(
        fresh(),
        { type: 'holdRequested' },
        { type: 'holdCreated', hold: HOLD },
        { type: 'releaseRequested' },
        { type: ending },
      );
      expect(s.hold).toBeNull();
      expect(s.phase).toBe('browsing');
    }
  });

  it('paints the held range only on the hold’s own day', () => {
    const s = run(fresh(), { type: 'holdCreated', hold: HOLD });
    expect(heldRangeFor(s)).toEqual({ fromIndex: 20, toIndex: 22 });
    expect(heldRangeFor({ ...s, date: TOMORROW })).toBeNull();
  });

  it('lets the client dismiss the OTP sheet without starting anything', () => {
    const s = run(fresh(), { type: 'authRequested' }, { type: 'authDismissed' });
    expect(s.phase).toBe('browsing');
    expect(derive(s).otpOpen).toBe(false);
  });
});
