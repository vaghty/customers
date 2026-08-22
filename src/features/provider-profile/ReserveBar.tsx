import { Spinner } from '@/components/Spinner';
import { Button } from '@/ui';
import type { QuoteResponse } from '@/api/types';
import { formatDuration, formatToman } from '@/domain/money';
import { tehranTimeLabel } from '@/domain/time';
import { strings } from '@/lib/strings';

interface ReserveBarProps {
  selectedServiceCount: number;
  totalDurationMin: number;
  totalPriceRial: number;
  /**
   * The server's price for this basket, or null while it is still loading or
   * nothing is selected.
   *
   * The bar's headline figure is `quote.payableNowRial` — the deposit plus the
   * guarantee fee, which is what the gateway will charge. It used to be
   * `totalPriceRial`, the full salon price, which on a 30%-deposit booking is
   * roughly three times too large. A client who reads that number, taps
   * «رزرو», and then sees a smaller figure has been shown two different
   * prices for the same appointment before they have paid anything.
   */
  quote: QuoteResponse | null;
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
  quote,
  selectedTime,
  onReserve,
  loading = false,
}: ReserveBarProps) {
  const isFree = totalPriceRial === 0;

  // While the quote is in flight the bar shows the duration alone rather than
  // a placeholder price. Showing the service price "for now" and swapping it
  // for a smaller one a moment later is the exact confusion this is fixing.
  const headline = (() => {
    if (selectedServiceCount === 0) return strings.services.selectPrompt;
    if (isFree)
      return `${formatDuration(totalDurationMin)} · ${strings.payments.freeBadge}`;
    if (!quote) return formatDuration(totalDurationMin);
    return `${formatDuration(totalDurationMin)} · ${formatToman(quote.payableNowRial)}`;
  })();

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
          {headline}
        </strong>
        {/* The second line is what makes the first one honest: it names the
            headline as the amount payable now and states the remainder, so
            the smaller figure never reads as a discount on the service. */}
        {quote && !isFree && quote.remainderRial > 0 && (
          <span className="block truncate text-[0.72rem] text-text-faint">
            {strings.money.payableNow} ·{' '}
            {strings.money.remainder}: {formatToman(quote.remainderRial)}
          </span>
        )}
      </div>
      <Button
        variant="primary"
        disabled={disabled}
        busy={loading}
        onClick={onReserve}
        className="flex-none whitespace-nowrap min-[960px]:w-full"
      >
        {loading && <Spinner size={1} />}
        {buttonLabel}
      </Button>
    </footer>
  );
}
