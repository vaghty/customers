import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { ErrorState } from '@/components/ErrorState';
import { Spinner } from '@/components/Spinner';
import { ApiError } from '@/api/errors';
import { getReservationDetail } from '@/api/reservations';
import type { ReservationDetailResponse } from '@/api/types';
import { useSession } from '@/auth/session';
import { formatDuration, formatPhone, formatToman } from '@/domain/money';
import { errorMessage, strings } from '@/lib/strings';
import { paymentCopy } from '@/features/booking/paymentCopy';
import { jalaliDayLabel, tehranDateOf, tehranTimeLabel } from '@/domain/time';
import * as pendingReservation from '@/features/booking/pendingReservation';
import { track } from '@/lib/analytics';
import { markHasBooked } from '@/pwa/storage';
import { Button, Card, MoneyBreakdown } from '@/ui';
import { pageTitle, useHead } from '@/lib/useHead';

const MAX_POLL_ATTEMPTS = 15;
const POLL_INTERVAL_MS = 3000;

type PageState =
  | { kind: 'resolving' }
  | { kind: 'generic' }
  | { kind: 'polling' }
  | { kind: 'confirmed'; detail: ReservationDetailResponse }
  | { kind: 'timeout' }
  | { kind: 'error'; error: ApiError };

/**
 * Post-payment landing target. The backend never hands the reservation id
 * back through the redirect itself, so the id is recovered from the
 * localStorage handoff written right before `location.assign(redirectUrl)`
 * — read exactly once, so a reload mid-poll naturally falls back to the
 * generic-success state instead of re-fetching forever.
 */
export default function PaymentSuccessPage() {
  useHead({ title: pageTitle(strings.head.paymentSuccess) });

  const { status: sessionStatus } = useSession();
  const [, navigate] = useLocation();
  const [state, setState] = useState<PageState>({ kind: 'resolving' });
  const idRef = useRef<string | null>(null);
  const idResolvedRef = useRef(false);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    // Session's own boot-time refresh and http.ts's independent 401-retry
    // refresh both use the same stored refresh token — firing both at once
    // risks a rotation race, so wait for the boot refresh to settle first.
    if (sessionStatus === 'restoring') return;

    if (!idResolvedRef.current) {
      idRef.current = pendingReservation.take();
      idResolvedRef.current = true;
    }
    const id = idRef.current;
    if (!id) {
      setState({ kind: 'generic' });
      return;
    }

    let cancelled = false;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    async function poll(attempt: number) {
      setState({ kind: 'polling' });
      try {
        const detail = await getReservationDetail(id!);
        if (cancelled) return;
        if (detail.status === 'confirmed' || detail.status === 'completed') {
          // The bottom of the funnel, and the only place it can honestly be
          // recorded: the gateway's redirect proves the payer came back, not
          // that the payment verified. This branch is the server confirming it.
          track({ name: 'payment_succeeded', reservationId: id! });
          setState({ kind: 'confirmed', detail });
          return;
        }
        if (attempt >= MAX_POLL_ATTEMPTS) {
          setState({ kind: 'timeout' });
          return;
        }
        timeoutHandle = setTimeout(
          () => void poll(attempt + 1),
          POLL_INTERVAL_MS,
        );
      } catch (err) {
        if (cancelled) return;
        // A payer with no live session still paid. The gateway may return
        // them in a different browser context than the one that started
        // checkout — on iOS the return opens in Safari rather than in an
        // installed PWA, and the two do not share storage — so a 401 here
        // means "we cannot show you the details", not "something went
        // wrong". Rendering an error page immediately after a successful
        // payment is alarming and, worse, invites a second attempt.
        if (
          err instanceof ApiError &&
          (err.code === 'UNAUTHORIZED' || err.status === 401)
        ) {
          setState({ kind: 'generic' });
          return;
        }
        setState({
          kind: 'error',
          error:
            err instanceof ApiError
              ? err
              : new ApiError({
                  code: 'UNKNOWN',
                  status: 0,
                  message: strings.errors.UNKNOWN,
                }),
        });
      }
    }

    void poll(1);

    return () => {
      cancelled = true;
      if (timeoutHandle) clearTimeout(timeoutHandle);
    };
  }, [sessionStatus, retryTick]);

  // Feeds the install prompt's trigger policy. Someone who has paid for a
  // booking is the one audience for whom "install this" is plausibly welcome,
  // and it is the only place in the app that fact is known.
  useEffect(() => {
    if (state.kind === 'confirmed' || state.kind === 'generic') {
      markHasBooked();
    }
  }, [state.kind]);

  function handleRetry() {
    setRetryTick((t) => t + 1);
  }

  return (
    <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
      <Card className="w-full max-w-[420px]">
        {state.kind === 'resolving' || state.kind === 'polling' ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <Spinner label={paymentCopy.verifyingTitle} />
            <p className="text-[0.85rem] text-text-soft">
              {paymentCopy.verifyingDescription}
            </p>
          </div>
        ) : state.kind === 'generic' ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <p className="text-[0.98rem] font-bold text-text">
              {paymentCopy.genericSuccessTitle}
            </p>
            <p className="text-[0.85rem] text-text-soft">
              {paymentCopy.genericSuccessDescription}
            </p>
            <Button onClick={() => navigate('/profile')}>
              {paymentCopy.viewReservationsCta}
            </Button>
          </div>
        ) : state.kind === 'timeout' ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <p className="text-[0.85rem] text-text-soft">
              {paymentCopy.verifyingTimeoutDescription}
            </p>
            <Button onClick={() => navigate('/profile')}>
              {paymentCopy.viewReservationsCta}
            </Button>
          </div>
        ) : state.kind === 'confirmed' ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <p className="text-[0.98rem] font-bold text-text">
              {paymentCopy.successTitle}
            </p>
            <p className="text-[0.85rem] text-text-soft">
              {jalaliDayLabel(tehranDateOf(new Date(state.detail.startTime)))} ·{' '}
              {tehranTimeLabel(new Date(state.detail.startTime))}
            </p>
            <p className="text-[0.9rem] text-text-soft">
              {formatDuration(state.detail.totalDurationMin)}
            </p>

            {/* Itemised, not a single figure. The client has just been charged
                the deposit plus the guarantee fee and still owes the
                remainder at the chair — showing only the service price here
                would imply they have paid it in full, and showing only the
                charged amount would hide what is still owed. Both numbers
                have to be on this screen or the client finds out at the
                counter. */}
            <MoneyBreakdown
              className="w-full text-start"
              lines={[
                {
                  label: strings.money.servicePrice,
                  rial: state.detail.money.totalPriceRial,
                },
                {
                  label: strings.money.deposit,
                  rial: state.detail.money.depositRial,
                },
                {
                  label: strings.money.guaranteeFee,
                  rial: state.detail.money.guaranteeFeeRial,
                },
                {
                  label: strings.money.payableNow,
                  rial: state.detail.money.payableNowRial,
                  kind: 'total',
                  hideWhenZero: false,
                },
              ]}
              note={
                state.detail.money.remainderRial > 0
                  ? strings.money.remainderNote(
                      formatToman(state.detail.money.remainderRial),
                    )
                  : strings.money.fullyPrepaidNote
              }
            />
            {state.detail.providerPhone && (
              <a
                href={`tel:${state.detail.providerPhone}`}
                className="text-[0.9rem] font-bold text-accent-hover underline underline-offset-2"
              >
                {paymentCopy.providerPhoneLabel} ·{' '}
                {formatPhone(state.detail.providerPhone)}
              </a>
            )}
            <Button onClick={() => navigate('/profile')}>
              {paymentCopy.viewReservationsCta}
            </Button>
          </div>
        ) : (
          <ErrorState
            title={strings.provider.loadErrorTitle}
            description={errorMessage(state.error.code)}
            onRetry={handleRetry}
            retryLabel={strings.common.retry}
          />
        )}
      </Card>
    </main>
  );
}
