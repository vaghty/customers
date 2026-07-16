import { Card, CardTitle } from '@/components/Card';
import { Checkbox } from '@/components/Checkbox';
import { faDigits, formatDuration, formatToman } from '@/lib/format';
import { strings } from '@/lib/strings';
import type { PublicService } from '@/api/types';

interface ServicePickerProps {
  services: PublicService[];
  selectedIds: Set<string>;
  onToggle: (serviceId: string) => void;
  delay?: number;
  className?: string;
}

/** Service checklist + running total (mockup .card-services). */
export function ServicePicker({
  services,
  selectedIds,
  onToggle,
  delay,
  className,
}: ServicePickerProps) {
  const selected = services.filter((s) => selectedIds.has(s.id));
  const totalDurationMin = selected.reduce((sum, s) => sum + s.durationMin, 0);
  const totalPriceRial = selected.reduce((sum, s) => sum + s.priceRial, 0);

  return (
    <Card delay={delay} className={className}>
      <CardTitle>{strings.services.cardTitle}</CardTitle>
      {services.map((service) => (
        <Checkbox
          key={service.id}
          checked={selectedIds.has(service.id)}
          onChange={() => onToggle(service.id)}
          className="-mx-[0.5rem] rounded-sm border-t border-hair px-[0.5rem] py-[0.7rem] transition-colors duration-150 ease-(--ease) first:border-t-0 hover:bg-white/[0.025]"
        >
          <span className="flex-1 text-[0.92rem] text-text">{service.name}</span>
          <span className="text-[0.82rem] text-text-faint [font-variant-numeric:tabular-nums]">
            {formatDuration(service.durationMin)}
          </span>
          <span className="min-w-[6rem] text-end text-[0.92rem] font-bold text-text [font-variant-numeric:tabular-nums]">
            {formatToman(service.priceRial)}
          </span>
        </Checkbox>
      ))}
      <div className="mt-[0.9rem] flex items-baseline justify-between border-t border-hair pt-[0.9rem] text-[0.85rem] text-text-soft">
        <span>
          {selected.length > 0
            ? strings.services.countSelected(faDigits(selected.length))
            : strings.services.selectPrompt}
        </span>
        {selected.length > 0 && (
          <strong className="text-[1rem] text-accent-hover [font-variant-numeric:tabular-nums]">
            {formatDuration(totalDurationMin)} · {formatToman(totalPriceRial)}
          </strong>
        )}
      </div>
    </Card>
  );
}
