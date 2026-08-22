import { tehranDayStart } from '@/domain/time';

/**
 * A half-open window, as ISO instants.
 *
 * Declared here rather than imported from `api/` on purpose: `domain/` is the
 * layer that must not know an HTTP client exists, so that its rules can be
 * reasoned about and tested without one. The availability response happens to
 * be shaped like this, and structural typing means it satisfies these
 * parameters with no adapter — but the dependency runs from the caller
 * inwards, never from the domain outwards.
 */
export interface TimeInterval {
  start: string;
  end: string;
}

/** The three interval lists a day's availability is described by. */
export interface DayIntervals {
  /** When the provider is open at all. */
  open: TimeInterval[];
  /** Taken — a held or confirmed reservation, or a blocked exception. */
  busy: TimeInterval[];
  /**
   * Bookable right now. The server has already subtracted lead time, breaks
   * and the past, so this is not simply `open` minus `busy`.
   */
  free: TimeInterval[];
}

/** How far into the future a client may book (Appendix A.6). */
export const MAX_BOOKING_HORIZON_DAYS = 60;

const ROW_MINUTES = 30;
const ROWS_PER_DAY = 48;
const ROW_MS = ROW_MINUTES * 60_000;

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

function overlapsAny(
  start: Date,
  end: Date,
  intervals: TimeInterval[],
): boolean {
  return intervals.some(
    (iv) => start < new Date(iv.end) && end > new Date(iv.start),
  );
}

function startsInside(instant: Date, intervals: TimeInterval[]): boolean {
  return intervals.some(
    (iv) => new Date(iv.start) <= instant && instant < new Date(iv.end),
  );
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
 * The [first, lastExclusive) 30-minute row indices spanning the provider's
 * working window for the day — the bounding envelope of all `open` intervals,
 * snapped to the grid (start floored, end ceiled). Returns null when the
 * provider isn't open at all that day (`open: []`, e.g. a day-off exception),
 * which the caller renders as a "closed" empty state rather than a wall of
 * inactive rows. Gaps BETWEEN open intervals (a lunch break / split shift)
 * stay inside the envelope and still render as `inactive` — only the hours
 * strictly before opening and after closing are dropped.
 */
function openEnvelope(
  open: TimeInterval[],
  dayStart: Date,
): { first: number; lastExclusive: number } | null {
  if (open.length === 0) return null;
  let first = ROWS_PER_DAY;
  let lastExclusive = 0;
  for (const iv of open) {
    const startIdx = Math.floor(
      (new Date(iv.start).getTime() - dayStart.getTime()) / ROW_MS,
    );
    const endIdx = Math.ceil(
      (new Date(iv.end).getTime() - dayStart.getTime()) / ROW_MS,
    );
    if (startIdx < first) first = startIdx;
    if (endIdx > lastExclusive) lastExclusive = endIdx;
  }
  first = Math.max(0, first);
  lastExclusive = Math.min(ROWS_PER_DAY, lastExclusive);
  return first < lastExclusive ? { first, lastExclusive } : null;
}

/**
 * Slices a day's WORKING WINDOW into 30-minute rows (not the whole 24h day).
 * Each row's `index` is still its absolute 0..47 position within the
 * Tehran-local day — the array simply starts at the opening row and ends at
 * the closing row, so callers must never assume `array position === index`
 * (they look up by the `index` field). State precedence per row: `reserved`
 * if it overlaps any busy interval, `free` if the row's start instant lies
 * inside a free interval, else `inactive` (a mid-window gap, lead-time, or
 * past — the API already subtracts all of those from `free`). Returns `[]`
 * when the provider is closed all day.
 */
export function buildDayRows(
  availability: DayIntervals,
  date: string,
): HourRow[] {
  const dayStart = tehranDayStart(date);
  const envelope = openEnvelope(availability.open, dayStart);
  if (!envelope) return [];

  const rows: HourRow[] = [];
  for (let index = envelope.first; index < envelope.lastExclusive; index++) {
    const start = new Date(dayStart.getTime() + index * ROW_MS);
    const end = new Date(start.getTime() + ROW_MS);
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
  // Iterate by value and compare the absolute `.index` field — the array no
  // longer starts at index 0 (it starts at the opening row), so array
  // position and `.index` are not interchangeable.
  for (const row of rows) {
    if (row.index < fromIndex || row.state !== 'free') continue;
    const slotEnd = new Date(row.start.getTime() + durationMin * 60_000);
    const fits = freeIntervals.some(
      (iv) => row.start >= new Date(iv.start) && slotEnd <= new Date(iv.end),
    );
    if (fits) return row.index;
  }
  return null;
}

/** Visual highlight span only — never used to validate a fit. */
export function selectionRowSpan(durationMin: number): number {
  return Math.max(1, Math.ceil(durationMin / ROW_MINUTES));
}

/** Absolute `.index` of the row whose `[start, end)` contains `instant`, or -1 if none. */
export function rowIndexForInstant(rows: HourRow[], instant: Date): number {
  return (
    rows.find((row) => instant >= row.start && instant < row.end)?.index ?? -1
  );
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
export function applyHeldRange(
  rows: HourRow[],
  range: HeldRange | null,
): HourRow[] {
  if (!range) return rows;
  return rows.map((row) =>
    row.index >= range.fromIndex && row.index < range.toIndex
      ? { ...row, state: 'held' }
      : row,
  );
}
