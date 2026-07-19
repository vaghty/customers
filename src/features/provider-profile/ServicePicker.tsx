import { Card, CardTitle } from '@/components/Card';
import { Checkbox } from '@/components/Checkbox';
import { faDigits, formatDuration, formatToman } from '@/lib/format';
import { strings } from '@/lib/strings';
import type { PublicService } from '@/api/types';

interface ServicePickerProps {
  services: PublicService[];
  selectedIds: Set<string>;
  onToggle: (serviceId: string) => void;
  /** When false, only zero-price services can be booked — the backend
   *  refuses anything with a total above zero (PAYMENTS_DISABLED), so a paid
   *  row is rendered unselectable rather than failing at checkout. */
  paymentsEnabled?: boolean;
  delay?: number;
  className?: string;
}

/**
 * Service checklist + running total. Each row is a self-contained, tappable
 * card: name leads, duration sits under it as supporting detail, price is
 * right-aligned and tabular so a column of prices scans vertically.
 * Selection is carried by fill + border, never by color alone (the checkbox
 * state is the accessible signal).
 */
export function ServicePicker({
  services,
  selectedIds,
  onToggle,
  paymentsEnabled = true,
  delay,
  className,
}: ServicePickerProps) {
  const selected = services.filter((s) => selectedIds.has(s.id));
  const totalDurationMin = selected.reduce((sum, s) => sum + s.durationMin, 0);
  const totalPriceRial = selected.reduce((sum, s) => sum + s.priceRial, 0);

  return (
    <Card delay={delay} className={className}>
      <CardTitle>{strings.services.cardTitle}</CardTitle>

      <div className="flex flex-col gap-1.5">
        {services.map((service) => {
          const isSelected = selectedIds.has(service.id);
          const isFree = service.priceRial === 0;
          const blocked = !paymentsEnabled && !isFree;
          return (
            <Checkbox
              key={service.id}
              checked={isSelected}
              disabled={blocked}
              onChange={() => onToggle(service.id)}
              className={[
                'rounded-md border px-3 py-3 transition-colors duration-150 ease-(--ease)',
                blocked
                  ? 'border-transparent opacity-55'
                  : isSelected
                    ? 'border-accent/40 bg-accent-wash'
                    : 'border-transparent hover:bg-surface-hover',
              ].join(' ')}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[0.95rem] font-semibold leading-snug text-text">
                  {service.name}
                </span>
                <span className="text-[0.78rem] text-text-faint [font-variant-numeric:tabular-nums]">
                  {formatDuration(service.durationMin)}
                  {blocked ? ` · ${strings.payments.paidServiceBadge}` : ''}
                </span>
              </span>
              <span className="flex-none text-[0.95rem] font-bold text-text [font-variant-numeric:tabular-nums]">
                {isFree
                  ? strings.payments.freeBadge
                  : formatToman(service.priceRial)}
              </span>
            </Checkbox>
          );
        })}
      </div>

      <div className="mt-[0.9rem] flex items-baseline justify-between gap-3 border-t border-hair pt-[0.9rem] text-[0.85rem] text-text-soft">
        <span>
          {selected.length > 0
            ? strings.services.countSelected(faDigits(selected.length))
            : strings.services.selectPrompt}
        </span>
        {selected.length > 0 && (
          <strong className="text-[1rem] text-accent [font-variant-numeric:tabular-nums]">
            {formatDuration(totalDurationMin)} ·{' '}
            {totalPriceRial === 0
              ? strings.payments.freeBadge
              : formatToman(totalPriceRial)}
          </strong>
        )}
      </div>
    </Card>
  );
}
