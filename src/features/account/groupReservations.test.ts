import { describe, expect, it } from 'vitest';
import { groupReservations } from '@/features/account/groupReservations';
import type { ClientReservationItem } from '@/api/types';

const NOW = new Date('2026-08-22T12:00:00.000Z');

function item(
  id: string,
  startTime: string,
  status: ClientReservationItem['status'] = 'confirmed',
): ClientReservationItem {
  return { id, startTime, status } as ClientReservationItem;
}

/** The endpoint's real order: startTime DESC. */
const FEED = [
  item('mar', '2026-09-20T10:00:00.000Z'),
  item('sep', '2026-09-01T10:00:00.000Z'),
  item('tomorrow', '2026-08-23T10:00:00.000Z'),
  item('yesterday', '2026-08-21T10:00:00.000Z', 'completed'),
  item('lastweek', '2026-08-15T10:00:00.000Z', 'completed'),
];

describe('groupReservations', () => {
  it('splits future live bookings from everything else', () => {
    const [upcoming, past] = groupReservations(FEED, NOW);
    expect(upcoming?.key).toBe('upcoming');
    expect(upcoming?.items.map((i) => i.id)).toEqual(['tomorrow', 'sep', 'mar']);
    expect(past?.key).toBe('past');
    expect(past?.items.map((i) => i.id)).toEqual(['yesterday', 'lastweek']);
  });

  it('orders upcoming soonest-first, reversing the feed', () => {
    // The API's DESC order is right for history and backwards for the future:
    // it would put next March above tomorrow.
    const [upcoming] = groupReservations(FEED, NOW);
    expect(upcoming?.items[0]?.id).toBe('tomorrow');
  });

  it('leaves past in the feed order — most recent first', () => {
    const [, past] = groupReservations(FEED, NOW);
    expect(past?.items[0]?.id).toBe('yesterday');
  });

  it('treats a cancelled future booking as past', () => {
    // It is over. Only its timestamp is in the future, and listing it above a
    // live appointment would be actively misleading.
    const groups = groupReservations(
      [item('cancelled', '2026-08-30T10:00:00.000Z', 'cancelled_client')],
      NOW,
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]?.key).toBe('past');
  });

  it('counts a still-held future booking as upcoming', () => {
    const groups = groupReservations(
      [item('held', '2026-08-30T10:00:00.000Z', 'held')],
      NOW,
    );
    expect(groups[0]?.key).toBe('upcoming');
  });

  it('emits no empty groups', () => {
    expect(groupReservations([], NOW)).toEqual([]);
    const onlyPast = groupReservations(
      [item('a', '2026-01-01T10:00:00.000Z', 'completed')],
      NOW,
    );
    expect(onlyPast).toHaveLength(1);
    expect(onlyPast[0]?.key).toBe('past');
  });

  it('puts a booking starting exactly now in upcoming', () => {
    const groups = groupReservations(
      [item('now', NOW.toISOString())],
      NOW,
    );
    expect(groups[0]?.key).toBe('upcoming');
  });

  it('does not mutate the caller’s array', () => {
    // `reverse()` is in-place; grouping must not reorder the hook's state.
    const input = [...FEED];
    groupReservations(input, NOW);
    expect(input.map((i) => i.id)).toEqual(FEED.map((i) => i.id));
  });
});
