import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { strings } from '@/lib/strings';
import * as pendingReservation from '@/features/booking/pendingReservation';

/** Post-payment failure landing target. */
export default function PaymentFailurePage() {
  const [, navigate] = useLocation();

  useEffect(() => {
    // Clear a stale pending-reservation marker so it can't be picked up by
    // a later visit to /payment/success — the value itself isn't needed here.
    pendingReservation.take();
  }, []);

  const backPath = pendingReservation.getLastProviderUsername();

  return (
    <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
      <Card className="flex w-full max-w-[420px] flex-col items-center gap-3 text-center">
        <p className="text-[0.98rem] font-bold text-text">
          {strings.payment.failureTitle}
        </p>
        <p className="text-[0.85rem] text-text-soft">
          {strings.payment.failureDescription}
        </p>
        <Button onClick={() => navigate(backPath ? `/${backPath}` : '/')}>
          {strings.payment.backToProviderCta}
        </Button>
      </Card>
    </main>
  );
}
