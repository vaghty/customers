import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { HourRow, RowState } from '@/domain/availability';
import { selectionRowSpan } from '@/domain/availability';
import { formatDuration } from '@/domain/money';
import { tehranTimeLabel } from '@/domain/time';
import { strings } from '@/lib/strings';

interface Selection {
  date: string;
  rowIndex: number;
}

interface HourGridProps {
  rows: HourRow[];
  date: string;
  selection: Selection | null;
  /** Pre-resolved effective duration (parent already applies the `||30` fallback). */
  selectionDurationMin: number;
  onSelectRow: (rowIndex: number) => void;
}

type VisualState = RowState | 'selected';

function assertNever(x: never): never {
  throw new Error(`Unhandled row visual state: ${JSON.stringify(x)}`);
}

const SLOT_BASE =
  'flex flex-1 items-center rounded-[8px] px-[0.55rem] py-[0.3rem] my-[0.16rem] transition-colors duration-[180ms] ease-(--ease)';

/**
 * Scrollable 48-row day grid (mockup .hours). Rendering/clickability is
 * gated on span membership, not `row.state === 'free'` alone: `findFit`
 * only requires the span's first row to be free — a later row in a valid
 * selection can independently compute as `reserved` in a normal
 * back-to-back-booking case, and must still render/behave as selected.
 */
export function HourGrid({
  rows,
  date,
  selection,
  selectionDurationMin,
  onSelectRow,
}: HourGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  function scrollToRow(index: number | undefined) {
    if (index === undefined) return;
    const container = scrollRef.current;
    const el = container?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (container && el) container.scrollTop = Math.max(0, el.offsetTop - 8);
  }

  // Day-change / initial-load scroll — first non-inactive row. Deliberately
  // NOT keyed on `rows` so a 20s poll never yanks the user's scroll position.
  useEffect(() => {
    const target = rows.find((r) => r.state !== 'inactive');
    scrollToRow(target?.index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // Selection-change scroll — fires on a new pick or a same-day jump, not on poll.
  useEffect(() => {
    if (selection && selection.date === date) scrollToRow(selection.rowIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection?.rowIndex, selection?.date]);

  const span = selectionRowSpan(selectionDurationMin);
  const activeSelection =
    selection && selection.date === date ? selection : null;

  /**
   * Row indices a keyboard can land on, in visual order.
   *
   * A busy day has thirty-odd slots and every free one used to be its own tab
   * stop, so reaching the content below the calendar meant pressing Tab thirty
   * times. This is the same roving-tabindex treatment the design system's
   * `Tabs` already uses: the grid takes ONE tab stop, and arrows move within
   * it.
   */
  const focusableIndices = rows
    .filter(
      (row) =>
        row.state === 'free' ||
        (activeSelection !== null &&
          row.index >= activeSelection.rowIndex &&
          row.index < activeSelection.rowIndex + span),
    )
    .map((row) => row.index);

  // The selected row owns the tab stop when there is one; otherwise the first
  // bookable row does. Falling back to the first keeps the grid reachable on a
  // day where nothing is selected yet, which is every first visit.
  const tabStopIndex =
    activeSelection && focusableIndices.includes(activeSelection.rowIndex)
      ? activeSelection.rowIndex
      : focusableIndices[0];

  function focusRow(index: number | undefined) {
    if (index === undefined) return;
    scrollRef.current
      ?.querySelector<HTMLElement>(`[data-index="${index}"]`)
      ?.focus();
  }

  /**
   * Arrow / Home / End within the grid.
   *
   * Up and Down rather than Left and Right, and therefore unaffected by RTL:
   * this is a vertical timetable, and the reading direction has no opinion
   * about which way is later in the day. Movement does not wrap — running past
   * the end of a day should stop, not silently return the user to the morning.
   */
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (focusableIndices.length === 0) return;
    const active = document.activeElement as HTMLElement | null;
    const current = Number(active?.dataset?.index ?? NaN);
    const at = focusableIndices.indexOf(current);
    if (at === -1) return;

    let next: number | undefined;
    if (event.key === 'ArrowDown') next = focusableIndices[at + 1];
    else if (event.key === 'ArrowUp') next = focusableIndices[at - 1];
    else if (event.key === 'Home') next = focusableIndices[0];
    else if (event.key === 'End') next = focusableIndices[focusableIndices.length - 1];
    else return;

    event.preventDefault();
    focusRow(next);
  }

  // Provider is closed all day (no open intervals → buildDayRows returned []).
  // Show a short notice instead of an empty scroll box.
  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-[0.85rem] text-text-soft">
        {strings.booking.dayClosed}
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[22px] bg-gradient-to-b from-card-solid to-transparent" />
      <div
        ref={scrollRef}
        className="vg-hours-scroll max-h-[340px] scroll-smooth overflow-y-auto min-[960px]:max-h-[480px]"
        onKeyDown={onKeyDown}
      >
        {rows.map((row) => {
          const inSpan =
            activeSelection !== null &&
            row.index >= activeSelection.rowIndex &&
            row.index < activeSelection.rowIndex + span;
          const isClickable = row.state === 'free' || inSpan;
          const visualState: VisualState = inSpan ? 'selected' : row.state;
          const isFirstOfSpan =
            inSpan && row.index === activeSelection?.rowIndex;
          const time = tehranTimeLabel(row.start);
          // Tehran-local full hour. NOT a UTC-minute check: Tehran :00 maps to
          // UTC :30 (the +03:30 offset inverts parity) — see domain/availability.ts.
          const isFullHour = row.index % 2 === 0;

          const rowClass = [
            'group flex w-full items-stretch gap-[0.6rem] min-h-[2.2rem] text-[0.78rem] text-start',
            isFullHour
              ? 'border-t-2 border-card-border'
              : 'border-t border-hair',
            row.index === rows[rows.length - 1]?.index
              ? 'border-b border-hair'
              : '',
            isClickable
              ? 'cursor-pointer focus-visible:rounded-[6px] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-hover'
              : '',
          ]
            .filter(Boolean)
            .join(' ');

          const labelClass = [
            'flex-none w-[2.7rem] pt-[0.48rem] [font-variant-numeric:tabular-nums]',
            row.state === 'inactive' && !inSpan
              ? 'text-inactive-text'
              : 'text-text-faint',
          ].join(' ');

          let slotClass = SLOT_BASE;
          let content: ReactNode = null;
          let ariaLabel: string | undefined;

          switch (visualState) {
            case 'free':
              slotClass +=
                ' text-text-faint group-hover:bg-accent-wash group-hover:text-accent-hover group-focus-visible:bg-accent-wash group-focus-visible:text-accent-hover';
              content = (
                <span className="ms-auto hidden text-[0.68rem] opacity-60 group-hover:inline group-focus-visible:inline">
                  {strings.booking.slotFreeHint}
                </span>
              );
              ariaLabel = strings.booking.slotFreeAriaLabel(time);
              break;
            case 'held':
              slotClass += ' bg-held-bg font-bold text-held';
              content = strings.booking.slotHeldLabel;
              ariaLabel = `${time}، ${strings.booking.slotHeldLabel}`;
              break;
            case 'reserved':
              slotClass += ' bg-reserved-bg font-bold text-reserved';
              content = strings.booking.slotReservedLabel;
              ariaLabel = `${time}، ${strings.booking.slotReservedLabel}`;
              break;
            case 'inactive':
              slotClass += ' vg-hatch font-semibold text-inactive-text';
              content = strings.booking.slotInactiveLabel;
              ariaLabel = `${time}، ${strings.booking.slotInactiveLabel}`;
              break;
            case 'selected':
              slotClass += ' vg-slot-selected font-bold';
              content = isFirstOfSpan
                ? strings.booking.slotSelectedLabel(
                    formatDuration(selectionDurationMin),
                  )
                : strings.booking.slotSelectedContinuation;
              ariaLabel = strings.booking.slotSelectedAriaLabel(time);
              break;
            default:
              assertNever(visualState);
          }

          const rowChildren = (
            <>
              <span className={labelClass}>{time}</span>
              <span className={slotClass}>{content}</span>
            </>
          );

          return isClickable ? (
            <button
              key={row.index}
              type="button"
              data-index={row.index}
              // Roving: exactly one row is in the tab order, so Tab moves past
              // the whole grid rather than through every slot in the day.
              tabIndex={row.index === tabStopIndex ? 0 : -1}
              className={rowClass}
              onClick={() => onSelectRow(row.index)}
              aria-label={ariaLabel}
            >
              {rowChildren}
            </button>
          ) : (
            <div
              key={row.index}
              data-index={row.index}
              className={rowClass}
              role="img"
              aria-label={ariaLabel}
            >
              {rowChildren}
            </div>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[22px] bg-gradient-to-t from-card-solid to-transparent" />
    </div>
  );
}
