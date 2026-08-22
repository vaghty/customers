import type { ReservationStatus } from '@/api/types';
import { accountCopy } from '@/features/account/copy';

const STATUS_CLASS: Record<ReservationStatus, string> = {
  held: 'bg-held-bg text-held',
  confirmed: 'bg-accent-wash text-accent-hover',
  completed: 'bg-inactive-bg text-text-soft',
  cancelled_client: 'bg-inactive-bg text-text-faint',
  cancelled_provider: 'bg-inactive-bg text-text-faint',
  no_show_client: 'bg-reserved-bg text-reserved',
  no_show_provider: 'bg-reserved-bg text-reserved',
};

interface StatusChipProps {
  status: ReservationStatus;
}

/** Small color-coded pill for a reservation's status (account/reservations tab). */
export function StatusChip({ status }: StatusChipProps) {
  return (
    <span
      className={`inline-flex flex-none items-center rounded-full px-2.5 py-1 text-[0.72rem] font-bold ${STATUS_CLASS[status]}`}
    >
      {accountCopy.reservationStatusLabel[status]}
    </span>
  );
}
