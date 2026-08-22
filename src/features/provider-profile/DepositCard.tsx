import { lazy, Suspense } from 'react';
import type { QuoteResponse } from '@/api/types';
import { formatToman } from '@/domain/money';
import { strings } from '@/lib/strings';
import { Card, MoneyBreakdown } from '@/ui';

/**
 * Lazy because it cannot render before a service is picked, which is always
 * after first paint and always behind a tap. This route carries the app's
 * tightest JS budget and the slider is ~2 KB of it.
 */
const DepositChooser = lazy(() =>
  import('@/features/booking/DepositChooser').then((m) => ({
    default: m.DepositChooser,
  })),
);

interface DepositCardProps {
  quote: QuoteResponse;
  onChange: (depositRial: number) => void;
  disabled: boolean;
}

/**
 * The deposit slider and the priced breakdown that answers it.
 *
 * Sits above the reserve bar rather than inside the hold sheet, because the
 * amount is sent WITH the hold: by the time the sheet is open the price is
 * already fixed, and a slider there would either be inert or would have to
 * re-price a live hold.
 */
export function DepositCard({ quote, onChange, disabled }: DepositCardProps) {
  return (
    <Card>
      {/* No fallback: the money breakdown below is the load-bearing part and is
          already rendered, so a blank space where the slider will be is quieter
          than a skeleton that flashes. */}
      <Suspense fallback={null}>
        <DepositChooser quote={quote} onChange={onChange} disabled={disabled} />
      </Suspense>
      <MoneyBreakdown
        lines={[
          { label: strings.money.servicePrice, rial: quote.totalPriceRial },
          { label: strings.money.deposit, rial: quote.depositRial },
          { label: strings.money.guaranteeFee, rial: quote.guaranteeFeeRial },
          {
            label: strings.money.payableNow,
            rial: quote.payableNowRial,
            kind: 'total',
            hideWhenZero: false,
          },
        ]}
        note={
          quote.remainderRial > 0
            ? strings.money.remainderNote(formatToman(quote.remainderRial))
            : strings.money.fullyPrepaidNote
        }
      />
    </Card>
  );
}
