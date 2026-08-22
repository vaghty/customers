import type { ClientReservationItem } from '@/api/types';

export interface ReservationGroup {
  key: 'upcoming' | 'past';
  items: ClientReservationItem[];
}

/**
 * Splits the booking history into "upcoming" and "past".
 *
 * WHY IT IS SAFE TO DO THIS CLIENT-SIDE
 * -------------------------------------
 * The endpoint returns `order: { startTime: 'DESC' }` — verified in
 * `reservation.repository.ts`, not assumed — so every future booking sorts
 * ahead of every past one and page 1 always holds the whole upcoming set. A
 * client-side split therefore cannot produce a partial "upcoming" group that
 * fills in as the user pages, which is the failure this would otherwise have.
 *
 * If that ordering ever changes, this must move to the server as a query
 * parameter. The test file asserts the assumption so the change is loud.
 *
 * WHY UPCOMING IS ORDERED SOONEST-FIRST
 * -------------------------------------
 * The API's DESC order is right for history — most recent at the top — and
 * exactly backwards for the future, where it puts next March above tomorrow.
 * The one booking a client opens this screen to check is the next one, so
 * upcoming is reversed and past is left alone.
 *
 * A cancelled booking whose time has not yet passed counts as PAST. It is
 * over; only its timestamp is in the future, and listing it under "upcoming"
 * would put a dead row above a live appointment.
 */
export function groupReservations(
  items: ClientReservationItem[],
  now: Date,
): ReservationGroup[] {
  const upcoming: ClientReservationItem[] = [];
  const past: ClientReservationItem[] = [];
  const at = now.getTime();

  for (const item of items) {
    const isLive = item.status === 'held' || item.status === 'confirmed';
    if (isLive && new Date(item.startTime).getTime() >= at) upcoming.push(item);
    else past.push(item);
  }

  const groups: ReservationGroup[] = [];
  if (upcoming.length > 0) {
    groups.push({ key: 'upcoming', items: upcoming.reverse() });
  }
  if (past.length > 0) groups.push({ key: 'past', items: past });
  return groups;
}
