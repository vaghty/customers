import { Button } from '@/components/Button';
import { Spinner } from '@/components/Spinner';
import { formatDuration, formatToman } from '@/lib/format';
import { tehranTimeLabel } from '@/lib/time';
import { strings } from '@/lib/strings';

interface ReserveBarProps {
  selectedServiceCount: number;
  totalDurationMin: number;
  totalPriceRial: number;
  selectedTime: Date | null;
  onReserve: () => void;
  /** True while the hold is being created — disables the button and shows a spinner. */
  loading?: boolean;
}

/** Sticky checkout bar (mockup .reserve-bar), adaptive across 3 states. */
export function ReserveBar({
  selectedServiceCount,
  totalDurationMin,
  totalPriceRial,
  selectedTime,
  onReserve,
  loading = false,
}: ReserveBarProps) {
  const totalLine =
    selectedServiceCount > 0
      ? `${formatDuration(totalDurationMin)} · ${formatToman(totalPriceRial)}`
      : strings.services.selectPrompt;

  let metaLine: string = strings.booking.reserveMetaNoSelection;
  let buttonLabel: string = strings.booking.reserveButtonNeedBoth;
  let disabled = true;

  if (selectedServiceCount > 0) {
    if (selectedTime) {
      const time = tehranTimeLabel(selectedTime);
      metaLine = strings.booking.reserveMetaAt(time);
      buttonLabel = strings.booking.reserveButtonConfirm(time);
      disabled = false;
    } else {
      buttonLabel = strings.booking.reserveButtonNeedTime;
    }
  }

  return (
    <footer className="vg-reserve-bar fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 px-[clamp(1rem,4vw,2rem)] py-[0.9rem] pb-[calc(0.9rem+env(safe-area-inset-bottom))]">
      <div className="min-w-0">
        <span className="block truncate text-[0.78rem] text-text-soft">{metaLine}</span>
        <strong className="block truncate text-[1rem] font-bold text-text [font-variant-numeric:tabular-nums]">
          {totalLine}
        </strong>
      </div>
      <Button
        variant="primary"
        disabled={disabled || loading}
        onClick={onReserve}
        className="flex-none flex items-center gap-2 whitespace-nowrap"
      >
        {loading && <Spinner size={1} />}
        {buttonLabel}
      </Button>
    </footer>
  );
}
