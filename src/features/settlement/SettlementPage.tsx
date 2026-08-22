import { useState } from 'react';
import { useLocation, type RouteComponentProps } from 'wouter';
import { ApiError } from '@/api/errors';
import { getSettlementRequest, paySettlementRequest } from '@/api/settlements';
import type { SettlementRequestResponse } from '@/api/types';
import { useResource } from '@/application/resource';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/Skeleton';
import { useSession } from '@/auth/session';
import { formatToman } from '@/domain/money';
import { jalaliDayLabel, tehranDateOf, tehranTimeLabel } from '@/domain/time';
import { errorMessage, strings } from '@/lib/strings';
import { pageTitle, useHead } from '@/lib/useHead';
import { track } from '@/lib/analytics';
import { settlementCopy } from '@/features/settlement/copy';
import { Button, Callout, Card, CardTitle, Stat } from '@/ui';

/** Terminal states carry an explanation instead of a pay button. */
const TERMINAL: Record<string, { title: string; body: string } | undefined> = {
  paid: {
    title: settlementCopy.statusPaidTitle,
    body: settlementCopy.statusPaidBody,
  },
  expired: {
    title: settlementCopy.statusExpiredTitle,
    body: settlementCopy.statusExpiredBody,
  },
  cancelled: {
    title: settlementCopy.statusCancelledTitle,
    body: settlementCopy.statusCancelledBody,
  },
};

type SettlementPageProps = RouteComponentProps<{ id: string }>;

/**
 * `/settle/:id` — the client half of remainder collection.
 *
 * The provider dashboard has been able to create these requests since the
 * money model landed, and the link it hands the client used to resolve to a
 * 404: there was no route, no API module and no screen. A deposit-based
 * booking could be priced with a remainder that the client was shown in three
 * places and could not pay anywhere.
 *
 * Checkout deliberately reuses the reservation flow's plumbing rather than
 * growing a second one — same `{ redirectUrl }` contract, same
 * `/payment/callback` leg — so there is one gateway return path in the app.
 */
export default function SettlementPage({ params }: SettlementPageProps) {
  const { id } = params;
  const [, navigate] = useLocation();
  const session = useSession();
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  useHead({ title: pageTitle(settlementCopy.title) });

  const request = useResource<SettlementRequestResponse>(
    session.status === 'authenticated' ? `/settlement-requests/${id}` : null,
    () => getSettlementRequest(id),
    // An amount owed does not drift second to second, and re-fetching on every
    // focus change would re-render the figure the client is reading.
    { staleMs: 30_000, enabled: session.status === 'authenticated' },
  );

  // The link arrives by SMS, so it is routinely opened in a browser with no
  // session at all. Bounce through login and come straight back.
  if (session.status === 'anonymous') {
    navigate(`/login?next=/settle/${id}`, { replace: true });
    return null;
  }

  async function handlePay() {
    if (paying) return;
    setPaying(true);
    setPayError(null);
    try {
      const { redirectUrl } = await paySettlementRequest(id);
      track({ name: 'settlement_paid', settlementId: id });
      window.location.assign(redirectUrl);
    } catch (err) {
      setPayError(errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'));
      setPaying(false);
    }
  }

  if (request.error) {
    return (
      <main className="mx-auto w-full max-w-[520px] p-[clamp(1rem,4vw,2.5rem)]">
        <ErrorState
          title={settlementCopy.loadErrorTitle}
          description={errorMessage(
            request.error instanceof ApiError ? request.error.code : 'UNKNOWN',
          )}
        />
      </main>
    );
  }

  const data = request.data;
  const terminal = data ? TERMINAL[data.status] : undefined;
  const expiresAt = data ? new Date(data.expiresAt) : null;

  return (
    <main className="mx-auto w-full max-w-[520px] p-[clamp(1rem,4vw,2.5rem)]">
      <Card>
        <CardTitle>{settlementCopy.title}</CardTitle>

        {request.isLoading || !data ? (
          <Skeleton className="h-28 w-full rounded-md" />
        ) : terminal ? (
          <Callout tone="accent" title={terminal.title}>
            {terminal.body}
          </Callout>
        ) : (
          <>
            <p className="vg-card__body">{settlementCopy.intro}</p>

            <Stat
              label={settlementCopy.amountLabel}
              value={formatToman(data.amountRial)}
              tone="accent"
            />

            {expiresAt && (
              <p className="text-[0.8rem] text-text-faint [font-variant-numeric:tabular-nums]">
                {settlementCopy.expiresPrefix}{' '}
                {jalaliDayLabel(tehranDateOf(expiresAt))} ·{' '}
                {tehranTimeLabel(expiresAt)}
              </p>
            )}

            {payError && (
              <p role="alert" className="text-[0.82rem] text-reserved">
                {payError}
              </p>
            )}

            <Button
              variant="primary"
              block
              busy={paying}
              onClick={() => void handlePay()}
            >
              {paying ? settlementCopy.paying : settlementCopy.pay}
            </Button>
          </>
        )}

        {data && (
          <Button
            variant="ghost"
            block
            onClick={() => navigate(`/reservations/${data.reservationId}`)}
          >
            {settlementCopy.viewReservation}
          </Button>
        )}
      </Card>

      <p className="mt-4 text-center text-[0.78rem] text-text-faint">
        {strings.money.walletExplainer}
      </p>
    </main>
  );
}
