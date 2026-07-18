import { describe, expect, it } from 'vitest';
import type { DayAvailabilityResponse } from '@/api/types';
import {
  applyHeldRange,
  buildDayRows,
  findFit,
  rowIndexForInstant,
  selectionRowSpan,
} from '@/features/provider-profile/slotMath';

const DATE = '2026-07-16';

// Tehran 2026-07-16 spans 2026-07-15T20:30:00Z .. 2026-07-16T20:30:00Z (see
// time.test.ts). A full-day open window keeps every row (index 0..47) present,
// so array position === `.index` and the existing index-based assertions hold.
const FULL_DAY_OPEN = [
  { start: '2026-07-15T20:30:00.000Z', end: '2026-07-16T20:30:00.000Z' },
];

function availability(
  busy: DayAvailabilityResponse['busy'],
  free: DayAvailabilityResponse['free'],
  open: DayAvailabilityResponse['open'] = FULL_DAY_OPEN,
): DayAvailabilityResponse {
  return { date: DATE, open, busy, free };
}

describe('buildDayRows', () => {
  it('produces 48 rows aligned to the Tehran-local day (row 0 = 00:00, row 1 = 00:30)', () => {
    const rows = buildDayRows(availability([], []), DATE);
    expect(rows).toHaveLength(48);
    // 2026-07-16T00:00:00+03:30 === 2026-07-15T20:30:00.000Z (see time.test.ts).
    expect(rows[0]?.start.toISOString()).toBe('2026-07-15T20:30:00.000Z');
    expect(rows[0]?.end.toISOString()).toBe('2026-07-15T21:00:00.000Z');
    expect(rows[1]?.start.toISOString()).toBe('2026-07-15T21:00:00.000Z');
  });

  it('renders zero rows when the provider is closed all day (open: [])', () => {
    const rows = buildDayRows(availability([], [], []), DATE);
    expect(rows).toHaveLength(0);
  });

  it('renders only the working window, dropping pre-open/post-close rows but keeping absolute indices', () => {
    // Open Tehran 09:00-12:00 = 05:30Z-08:30Z → rows index 18 (09:00) .. 23 (11:30).
    const open = [
      { start: '2026-07-16T05:30:00Z', end: '2026-07-16T08:30:00Z' },
    ];
    const rows = buildDayRows(availability([], open, open), DATE);
    expect(rows).toHaveLength(6);
    expect(rows[0]?.index).toBe(18); // array starts at the opening row, not 0
    expect(rows[rows.length - 1]?.index).toBe(23);
    expect(rows.every((r) => r.state === 'free')).toBe(true);
  });

  it('keeps a mid-window split-shift gap as inactive rows inside the envelope', () => {
    // Two blocks: 09:00-10:00 (05:30-06:30Z) and 11:00-12:00 (07:30-08:30Z);
    // the 10:00-11:00 gap (index 20,21) stays inside the envelope as inactive.
    const open = [
      { start: '2026-07-16T05:30:00Z', end: '2026-07-16T06:30:00Z' },
      { start: '2026-07-16T07:30:00Z', end: '2026-07-16T08:30:00Z' },
    ];
    const rows = buildDayRows(availability([], open, open), DATE);
    expect(rows).toHaveLength(6); // envelope 09:00-12:00 = index 18..23
    expect(rows[0]?.index).toBe(18);
    const gap = rows.filter((r) => r.index === 20 || r.index === 21);
    expect(gap).toHaveLength(2);
    expect(gap.every((r) => r.state === 'inactive')).toBe(true);
  });

  it('marks a row reserved when a busy interval overlaps it, but not the row it merely touches', () => {
    // Tehran 08:00-12:00 free; Tehran 08:30-09:00 (row 17) busy.
    const rows = buildDayRows(
      availability(
        [{ start: '2026-07-16T05:00:00Z', end: '2026-07-16T05:30:00Z' }],
        [{ start: '2026-07-16T04:30:00Z', end: '2026-07-16T08:30:00Z' }],
      ),
      DATE,
    );
    // row 16 = Tehran 08:00-08:30 (04:30Z-05:00Z): free, unaffected by the busy interval starting right after it.
    expect(rows[16]?.state).toBe('free');
    // row 17 = Tehran 08:30-09:00 (05:00Z-05:30Z): exactly the busy interval.
    expect(rows[17]?.state).toBe('reserved');
    // row 18 = Tehran 09:00-09:30 (05:30Z-06:00Z): busy.end === row.start — touching, not overlapping, so free.
    expect(rows[18]?.state).toBe('free');
  });

  it('treats a free interval starting mid-row as not making that row free (row-start containment only)', () => {
    // Free starts at 04:45Z, 15 minutes into row 16 (04:30Z-05:00Z).
    const rows = buildDayRows(
      availability(
        [],
        [{ start: '2026-07-16T04:45:00Z', end: '2026-07-16T08:30:00Z' }],
      ),
      DATE,
    );
    expect(rows[16]?.state).toBe('inactive');
    expect(rows[17]?.state).toBe('free');
  });
});

describe('findFit', () => {
  it('finds the exact row when the duration fits precisely inside a free interval', () => {
    // Tehran 09:00-09:45 free (45 min); row 18 = 09:00.
    const rows = buildDayRows(
      availability(
        [],
        [{ start: '2026-07-16T05:30:00Z', end: '2026-07-16T06:15:00Z' }],
      ),
      DATE,
    );
    expect(
      findFit(
        rows,
        [{ start: '2026-07-16T05:30:00Z', end: '2026-07-16T06:15:00Z' }],
        0,
        45,
      ),
    ).toBe(18);
  });

  it('rejects a duration that starts within a free interval but spills into an adjacent busy interval', () => {
    // Free Tehran 09:00-09:45; busy Tehran 09:45-10:15 immediately after.
    const free = [
      { start: '2026-07-16T05:30:00Z', end: '2026-07-16T06:15:00Z' },
    ];
    const busy = [
      { start: '2026-07-16T06:15:00Z', end: '2026-07-16T06:45:00Z' },
    ];
    const rows = buildDayRows(availability(busy, free), DATE);
    expect(findFit(rows, free, 0, 60)).toBeNull();
  });

  it('returns null when no row is free, regardless of duration', () => {
    const rows = buildDayRows(availability([], []), DATE);
    expect(findFit(rows, [], 0, 30)).toBeNull();
  });

  it('skips a row whose own state is not free even if fromIndex points at it', () => {
    const free = [
      { start: '2026-07-16T05:30:00Z', end: '2026-07-16T06:15:00Z' },
    ];
    const rows = buildDayRows(availability([], free), DATE);
    // row 17 is inactive (before the free interval starts); scanning from there should land on row 18.
    expect(findFit(rows, free, 17, 30)).toBe(18);
  });
});

describe('selectionRowSpan', () => {
  it.each([
    [30, 1],
    [31, 2],
    [45, 2],
    [60, 2],
    [61, 3],
  ])('spans %i minutes as %i rows', (duration, expected) => {
    expect(selectionRowSpan(duration)).toBe(expected);
  });
});

describe('rowIndexForInstant', () => {
  it('finds the row containing an exact boundary instant', () => {
    const rows = buildDayRows(availability([], []), DATE);
    expect(rowIndexForInstant(rows, new Date('2026-07-16T05:30:00Z'))).toBe(18);
  });

  it('returns -1 for an instant outside the day', () => {
    const rows = buildDayRows(availability([], []), DATE);
    expect(rowIndexForInstant(rows, new Date('2026-07-20T00:00:00Z'))).toBe(-1);
  });
});

describe('applyHeldRange', () => {
  it('returns the same rows unchanged when range is null', () => {
    const rows = buildDayRows(availability([], []), DATE);
    expect(applyHeldRange(rows, null)).toEqual(rows);
  });

  it('forces rows inside the range to held regardless of their original state', () => {
    // row 16 free, row 17 reserved, row 18 free (see buildDayRows tests above).
    const rows = buildDayRows(
      availability(
        [{ start: '2026-07-16T05:00:00Z', end: '2026-07-16T05:30:00Z' }],
        [{ start: '2026-07-16T04:30:00Z', end: '2026-07-16T08:30:00Z' }],
      ),
      DATE,
    );
    const held = applyHeldRange(rows, { fromIndex: 16, toIndex: 19 });
    expect(held[16]?.state).toBe('held');
    expect(held[17]?.state).toBe('held');
    expect(held[18]?.state).toBe('held');
  });

  it('leaves rows outside the range untouched', () => {
    const rows = buildDayRows(availability([], []), DATE);
    const held = applyHeldRange(rows, { fromIndex: 10, toIndex: 12 });
    expect(held[9]?.state).toBe('inactive');
    expect(held[12]?.state).toBe('inactive');
    expect(held[10]?.state).toBe('held');
    expect(held[11]?.state).toBe('held');
  });

  it('spans a multi-row selection (toIndex exclusive)', () => {
    const rows = buildDayRows(availability([], []), DATE);
    const held = applyHeldRange(rows, { fromIndex: 0, toIndex: 3 });
    expect(held.slice(0, 3).every((r) => r.state === 'held')).toBe(true);
    expect(held[3]?.state).toBe('inactive');
  });
});
