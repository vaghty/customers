import type { DayAvailabilityResponse, TimeInterval } from '@/api/types';
import { tehranDayStart } from '@/lib/time';

/** How far into the future a client may book (Appendix A.6). */
export const MAX_BOOKING_HORIZON_DAYS = 60;

const ROW_MINUTES = 30;
const ROWS_PER_DAY = 48;

export type RowState = 'free' | 'held' | 'reserved' | 'inactive';

export interface HourRow {
  /** 0..47, stable position within the Tehran-local day. */
  index: number;
  /** Exact UTC instant the row starts. */
  start: Date;
  /** Exact UTC instant the row ends (start + 30 min). */
  end: Date;
  state: RowState;
}

function overlapsAny(start: Date, end: Date, intervals: TimeInterval[]): boolean {
  return intervals.some((iv) => start < new Date(iv.end) && end > new Date(iv.start));
}

function startsInside(instant: Date, intervals: TimeInterval[]): boolean {
  return intervals.some((iv) => new Date(iv.start) <= instant && instant < new Date(iv.end));
}

function resolveState(
  start: Date,
  end: Date,
  busy: TimeInterval[],
  free: TimeInterval[],
): RowState {
  if (overlapsAny(start, end, busy)) return 'reserved';
  if (startsInside(start, free)) return 'free';
  return 'inactive';
}

/**
 * Slices a day's availability into 48 fixed 30-minute rows. State precedence
 * per row: `reserved` if it overlaps any busy interval, `free` if the row's
 * start instant lies inside a free interval, else `inactive` (closed hours,
 * exceptions, lead-time, or past — the API already subtracts all of those
 * from `free`, so this function never needs to know why a row isn't free).
 */
export function buildDayRows(
  availability: DayAvailabilityResponse,
  date: string,
): HourRow[] {
  const dayStart = tehranDayStart(date);
  const rows: HourRow[] = [];
  for (let index = 0; index < ROWS_PER_DAY; index++) {
    const start = new Date(dayStart.getTime() + index * ROW_MINUTES * 60_000);
    const end = new Date(start.getTime() + ROW_MINUTES * 60_000);
    rows.push({
      index,
      start,
      end,
      state: resolveState(start, end, availability.busy, availability.free),
    });
  }
  return rows;
}

/**
 * First row index at or after `fromIndex` whose row is `free` AND whose
 * exact `[start, start+durationMin)` range fits entirely inside a single
 * free interval. Validity is checked against the real intervals, not row
 * states — a later row within the visual selection span may independently
 * compute as `reserved` (a normal back-to-back-booking scenario) without
 * that invalidating a fit that starts here.
 */
export function findFit(
  rows: HourRow[],
  freeIntervals: TimeInterval[],
  fromIndex: number,
  durationMin: number,
): number | null {
  for (let i = fromIndex; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.state !== 'free') continue;
    const slotEnd = new Date(row.start.getTime() + durationMin * 60_000);
    const fits = freeIntervals.some(
      (iv) => row.start >= new Date(iv.start) && slotEnd <= new Date(iv.end),
    );
    if (fits) return i;
  }
  return null;
}

/** Visual highlight span only — never used to validate a fit. */
export function selectionRowSpan(durationMin: number): number {
  return Math.max(1, Math.ceil(durationMin / ROW_MINUTES));
}

/** Row whose `[start, end)` contains `instant`, or -1 if none does. */
export function rowIndexForInstant(rows: HourRow[], instant: Date): number {
  return rows.findIndex((row) => instant >= row.start && instant < row.end);
}

export interface HeldRange {
  fromIndex: number;
  /** Exclusive. */
  toIndex: number;
}

/**
 * Force-overrides rows in `[fromIndex, toIndex)` to `'held'`, regardless of
 * their server-resolved state. The public availability API cannot
 * distinguish "held by me" from "reserved by anyone" (both collapse into
 * `busy`), so the client's own in-flight hold is rendered yellow purely
 * client-side, even once a later poll independently reports those rows as
 * `'reserved'`.
 */
export function applyHeldRange(rows: HourRow[], range: HeldRange | null): HourRow[] {
  if (!range) return rows;
  return rows.map((row) =>
    row.index >= range.fromIndex && row.index < range.toIndex
      ? { ...row, state: 'held' }
      : row,
  );
}
