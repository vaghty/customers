// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { HourGrid } from '@/features/provider-profile/HourGrid';
import type { HourRow } from '@/domain/availability';

afterEach(cleanup);

const DATE = '2026-08-25';

/** A morning of half-hour rows: some free, some taken. */
function rows(): HourRow[] {
  const states: HourRow['state'][] = [
    'inactive',
    'free',
    'free',
    'reserved',
    'free',
    'free',
  ];
  return states.map((state, i) => ({
    index: i,
    state,
    start: new Date(Date.UTC(2026, 7, 25, 5, i * 30)),
  })) as HourRow[];
}

function renderGrid(selection: { date: string; rowIndex: number } | null = null) {
  const onSelectRow = vi.fn();
  const utils = render(
    <HourGrid
      rows={rows()}
      date={DATE}
      selection={selection}
      selectionDurationMin={30}
      onSelectRow={onSelectRow}
    />,
  );
  return { ...utils, onSelectRow };
}

function tabStops(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>('button[tabindex="0"]'),
  );
}

describe('HourGrid — keyboard', () => {
  it('takes exactly one tab stop no matter how many slots are free', () => {
    // The defect this fixes: every free slot was its own tab stop, so reaching
    // the content below the calendar meant Tab-ing through the whole day.
    const { container } = renderGrid();
    expect(container.querySelectorAll('button').length).toBeGreaterThan(1);
    expect(tabStops(container)).toHaveLength(1);
  });

  it('puts the tab stop on the first bookable row when nothing is selected', () => {
    const { container } = renderGrid();
    expect(tabStops(container)[0]?.dataset.index).toBe('1');
  });

  it('moves the tab stop onto the selected row', () => {
    const { container } = renderGrid({ date: DATE, rowIndex: 4 });
    expect(tabStops(container)[0]?.dataset.index).toBe('4');
  });

  it('ArrowDown moves to the next bookable row, skipping taken ones', () => {
    const { container } = renderGrid();
    const grid = container.querySelector('.vg-hours-scroll')!;
    const first = container.querySelector<HTMLElement>('[data-index="1"]')!;
    first.focus();

    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(
      container.querySelector('[data-index="2"]'),
    );

    // Index 3 is reserved — the next press must skip it entirely.
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(
      container.querySelector('[data-index="4"]'),
    );
  });

  it('ArrowUp moves back', () => {
    const { container } = renderGrid();
    const grid = container.querySelector('.vg-hours-scroll')!;
    container.querySelector<HTMLElement>('[data-index="4"]')!.focus();
    fireEvent.keyDown(grid, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(
      container.querySelector('[data-index="2"]'),
    );
  });

  it('does not wrap past the end of the day', () => {
    // Running off the end should stop, not jump back to the morning.
    const { container } = renderGrid();
    const grid = container.querySelector('.vg-hours-scroll')!;
    const last = container.querySelector<HTMLElement>('[data-index="5"]')!;
    last.focus();
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(last);
  });

  it('Home and End jump to the first and last bookable rows', () => {
    const { container } = renderGrid();
    const grid = container.querySelector('.vg-hours-scroll')!;
    container.querySelector<HTMLElement>('[data-index="2"]')!.focus();

    fireEvent.keyDown(grid, { key: 'End' });
    expect((document.activeElement as HTMLElement).dataset.index).toBe('5');

    fireEvent.keyDown(grid, { key: 'Home' });
    expect((document.activeElement as HTMLElement).dataset.index).toBe('1');
  });

  it('leaves unbookable rows out of the tab order entirely', () => {
    const { container } = renderGrid();
    // Reserved/inactive rows render as div[role=img], never as buttons.
    expect(container.querySelector('[data-index="0"]')?.tagName).toBe('DIV');
    expect(container.querySelector('[data-index="3"]')?.tagName).toBe('DIV');
  });
});
