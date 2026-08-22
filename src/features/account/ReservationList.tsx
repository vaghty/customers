import { useMemo } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/Skeleton';
import { Spinner } from '@/components/Spinner';
import { errorMessage, strings } from '@/lib/strings';
import { accountCopy } from '@/features/account/copy';
import { groupReservations } from '@/features/account/groupReservations';
import { ReservationItem } from '@/features/account/ReservationItem';
import { useReservationActions } from '@/features/account/useReservationActions';
import { useReservations } from '@/features/account/useReservations';
import { Button } from '@/ui';

/**
 * The client's booking history, newest first.
 *
 * Roughly half of this component used to be the cancel/no-show/dispute state
 * machine and its three sheets. That moved to `useReservationActions` when
 * `/reservations/:id` needed the same actions — see the note there for why a
 * second implementation of cancellation specifically was not an option.
 */
const GROUP_LABEL = {
  upcoming: accountCopy.groupUpcoming,
  past: accountCopy.groupPast,
} as const;

export function ReservationList() {
  const reservations = useReservations();
  const { start, sheets } = useReservationActions(reservations.refetch);

  // Captured once per mount rather than read during render, so a row cannot
  // jump between groups as the user scrolls. `items` is the real dependency;
  // re-grouping when a page is appended is exactly what should happen.
  const now = useMemo(() => new Date(), []);
  const groups = useMemo(
    () => groupReservations(reservations.items, now),
    [reservations.items, now],
  );

  if (reservations.loading && reservations.items.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-30 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (reservations.error && reservations.items.length === 0) {
    return (
      <ErrorState
        title={strings.provider.loadErrorTitle}
        description={errorMessage(reservations.error.code)}
        onRetry={reservations.refetch}
        retryLabel={strings.common.retry}
      />
    );
  }

  if (reservations.items.length === 0) {
    return (
      <EmptyState
        title={accountCopy.emptyTitle}
        description={accountCopy.emptyDescription}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Grouped rather than one flat newest-first list. The client opens this
          screen to check their next appointment; before this it could sit
          anywhere below a year of history. The headings are real <h2>s, so the
          two regions are navigable by heading in a screen reader. */}
      {groups.map((group) => (
        <section key={group.key} className="flex flex-col gap-3">
          {/* The eyebrow RECIPE on a real <h2>, not the CardEyebrow component:
              that one is deliberately a <p> so a label does not enter the
              document outline. Here the outline is the point — these are two
              navigable regions — so it follows the same pattern Footer uses. */}
          <h2 className="vg-card__eyebrow mt-1">{GROUP_LABEL[group.key]}</h2>
          {group.items.map((item) => (
            <ReservationItem
              key={item.id}
              item={item}
              onCancel={(id) => start('cancel', id)}
              onReportNoShow={(id) => start('reportNoShow', id)}
              onDispute={(id) => start('dispute', id)}
            />
          ))}
        </section>
      ))}

      {reservations.hasMore && (
        <Button
          variant="secondary"
          disabled={reservations.loadingMore}
          onClick={reservations.loadMore}
          className="flex items-center justify-center gap-2"
        >
          {reservations.loadingMore && <Spinner size={1} />}
          {reservations.loadingMore
            ? accountCopy.loadingMore
            : accountCopy.loadMore}
        </Button>
      )}

      {sheets}
    </div>
  );
}
