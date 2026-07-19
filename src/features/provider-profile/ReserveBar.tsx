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

/**
 * Checkout affordance, adaptive across 3 selection states **and** two form
 * factors: on mobile a thumb-reachable bar pinned to the viewport bottom; from
 * 960px a static booking panel that sits under the calendar inside the sticky
 * column, because a fixed bottom bar is a phone pattern that reads as a
 * cookie banner on a wide screen.
 */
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
      ? `${formatDuration(totalDurationMin)} · ${
          totalPriceRial === 0
            ? strings.payments.freeBadge
            : formatToman(totalPriceRial)
        }`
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
    <footer className="vg-reserve-bar fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 px-[clamp(1rem,4vw,2rem)] py-[0.9rem] pb-[calc(0.9rem+env(safe-area-inset-bottom))] min-[960px]:static min-[960px]:z-auto min-[960px]:flex-col min-[960px]:items-stretch min-[960px]:gap-3 min-[960px]:rounded-lg min-[960px]:border min-[960px]:border-card-border min-[960px]:bg-card-fill min-[960px]:px-[1.4rem] min-[960px]:py-[1.2rem] min-[960px]:shadow-card">
      <div className="min-w-0">
        <span className="block truncate text-[0.76rem] text-text-faint">
          {metaLine}
        </span>
        <strong className="block truncate text-[1.05rem] font-bold leading-tight text-text [font-variant-numeric:tabular-nums]">
          {totalLine}
        </strong>
      </div>
      <Button
        variant="primary"
        disabled={disabled || loading}
        onClick={onReserve}
        className="flex flex-none items-center justify-center gap-2 whitespace-nowrap min-[960px]:w-full"
      >
        {loading && <Spinner size={1} />}
        {buttonLabel}
      </Button>
    </footer>
  );
}
