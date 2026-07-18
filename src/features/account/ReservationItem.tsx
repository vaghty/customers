import { Link } from 'wouter';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import type { ClientReservationItem } from '@/api/types';
import { formatDuration, formatPhone, formatToman } from '@/lib/format';
import { strings } from '@/lib/strings';
import { jalaliDayLabel, tehranDateOf, tehranTimeLabel } from '@/lib/time';
import { StatusChip } from '@/features/account/StatusChip';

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
    <Card noAnimation className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`/${item.providerUsername}`}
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

      <p className="text-[0.9rem] font-bold text-text [font-variant-numeric:tabular-nums]">
        {formatDuration(item.totalDurationMin)} ·{' '}
        {formatToman(item.totalPriceRial)}
      </p>

      {item.providerAddress && (
        <p className="text-[0.82rem] text-text-soft">{item.providerAddress}</p>
      )}

      {item.providerPhone && (
        <a
          href={`tel:${item.providerPhone}`}
          className="text-[0.85rem] font-bold text-accent-hover underline underline-offset-2"
        >
          {strings.account.callProviderLabel} ·{' '}
          {formatPhone(item.providerPhone)}
        </a>
      )}

      {actions.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2 border-t border-hair pt-3">
          {actions.includes('cancel') && (
            <Button
              variant="ghost"
              className="text-[0.8rem]"
              onClick={() => onCancel(item.id)}
            >
              {strings.account.cancelAction}
            </Button>
          )}
          {actions.includes('reportNoShow') && (
            <Button
              variant="ghost"
              className="text-[0.8rem]"
              onClick={() => onReportNoShow(item.id)}
            >
              {strings.account.reportNoShowAction}
            </Button>
          )}
          {actions.includes('dispute') && (
            <Button
              variant="ghost"
              className="text-[0.8rem]"
              onClick={() => onDispute(item.id)}
            >
              {strings.account.disputeAction}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
