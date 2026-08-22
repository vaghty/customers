import { strings } from '@/lib/strings';
import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { paymentCopy } from '@/features/booking/paymentCopy';
import * as pendingReservation from '@/features/booking/pendingReservation';
import { Button, Card } from '@/ui';
import { pageTitle, useHead } from '@/lib/useHead';
import { track } from '@/lib/analytics';

/** Post-payment failure landing target. */
export default function PaymentFailurePage() {
  useHead({ title: pageTitle(strings.head.paymentFailure) });

  const [, navigate] = useLocation();

  useEffect(() => {
    // Clear a stale pending-reservation marker so it can't be picked up by
    // a later visit to /payment/success. The value is also the only handle we
    // have on which booking failed, so it is read before being discarded.
    const failedId = pendingReservation.take();
    if (failedId) {
      // The gateway does not tell the client WHY, so the code is the landing
      // leg itself. Distinguishing a declined card from an abandoned checkout
      // needs the server's payment record, not this page.
      track({
        name: 'payment_failed',
        reservationId: failedId,
        code: 'gateway_failure_redirect',
      });
    }
  }, []);

  const backPath = pendingReservation.getLastProviderUsername();

  return (
    <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
      <Card className="flex w-full max-w-[420px] flex-col items-center gap-3 text-center">
        <p className="text-[0.98rem] font-bold text-text">
          {paymentCopy.failureTitle}
        </p>
        <p className="text-[0.85rem] text-text-soft">
          {paymentCopy.failureDescription}
        </p>
        <Button onClick={() => navigate(backPath ? `/${backPath}` : '/')}>
          {paymentCopy.backToProviderCta}
        </Button>
      </Card>
    </main>
  );
}
