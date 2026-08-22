import { Link } from 'wouter';
import type { ClientReservationItem } from '@/api/types';
import { formatDuration, formatPhone, formatToman } from '@/domain/money';
import { strings } from '@/lib/strings';
import { accountCopy } from '@/features/account/copy';
import { jalaliDayLabel, tehranDateOf, tehranTimeLabel } from '@/domain/time';
import { StatusChip } from '@/features/account/StatusChip';
import { Button, Card } from '@/ui';

type ActionKind = 'cancel' | 'reportNoShow' | 'dispute';

function availableActions(
  item: ClientReservationItem,
  now: Date,
): ActionKind[] {
  const actions: ActionKind[] = [];
  if (item.status === 'confirmed') {
    actions.push('cancel');
    if (new Date(item.startTime).getTime() < now.getTime())
      actions.push('reportNoShow');
  }
  if (item.status === 'no_show_client') actions.push('dispute');
  return actions;
}

interface ReservationItemProps {
  item: ClientReservationItem;
  onCancel: (id: string) => void;
  onReportNoShow: (id: string) => void;
  onDispute: (id: string) => void;
}

export function ReservationItem({
  item,
  onCancel,
  onReportNoShow,
  onDispute,
}: ReservationItemProps) {
  const start = new Date(item.startTime);
  const end = new Date(item.endTime);
  const actions = availableActions(item, new Date());

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        {/* Links to the booking, not to the provider. The provider page is a
            booking form; someone opening a past reservation wants the receipt,
            the address and the actions — which is what `/reservations/:id` is.
            Re-booking is one tap from there. */}
        <Link
          href={`/reservations/${item.id}`}
          className="rounded-sm text-[0.98rem] font-bold text-text underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover"
        >
          {item.providerDisplayName}
        </Link>
        <StatusChip status={item.status} />
      </div>

      <p className="text-[0.85rem] text-text-soft">
        {jalaliDayLabel(tehranDateOf(start))} · {tehranTimeLabel(start)}–
        {tehranTimeLabel(end)}
      </p>

      <p className="text-[0.85rem] text-text-soft">
        {formatDuration(item.totalDurationMin)}
      </p>

      {/* Paid and still-owed, not the salon price alone. `totalPriceRial` is
          what the appointment costs in full; on a 30% deposit the client has
          paid roughly a third of it, and a row showing only the full figure
          reads as a bill they have already settled. Both numbers, always. */}
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[0.9rem] [font-variant-numeric:tabular-nums]">
        <span className="font-bold text-text">
          {formatToman(item.money.payableNowRial)}
        </span>
        <span className="text-[0.78rem] text-text-faint">
          {strings.money.payableNow}
        </span>
        {item.money.remainderRial > 0 && (
          <>
            <span className="font-bold text-text-soft">
              {formatToman(item.money.remainderRial)}
            </span>
            <span className="text-[0.78rem] text-text-faint">
              {strings.money.remainder}
            </span>
          </>
        )}
      </p>

      {item.providerAddress && (
        <p className="text-[0.82rem] text-text-soft">{item.providerAddress}</p>
      )}

      {item.providerPhone && (
        <a
          href={`tel:${item.providerPhone}`}
          className="text-[0.85rem] font-bold text-accent-hover underline underline-offset-2"
        >
          {accountCopy.callProviderLabel} ·{' '}
          {formatPhone(item.providerPhone)}
        </a>
      )}

      {actions.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2 border-t border-hair pt-3">
          {actions.includes('cancel') && (
            <Button
              variant="secondary"
              className="text-[0.8rem]"
              onClick={() => onCancel(item.id)}
            >
              {accountCopy.cancelAction}
            </Button>
          )}
          {actions.includes('reportNoShow') && (
            <Button
              variant="secondary"
              className="text-[0.8rem]"
              onClick={() => onReportNoShow(item.id)}
            >
              {accountCopy.reportNoShowAction}
            </Button>
          )}
          {actions.includes('dispute') && (
            <Button
              variant="secondary"
              className="text-[0.8rem]"
              onClick={() => onDispute(item.id)}
            >
              {accountCopy.disputeAction}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
