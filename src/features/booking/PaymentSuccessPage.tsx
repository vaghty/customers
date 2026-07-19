import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ErrorState } from '@/components/ErrorState';
import { Spinner } from '@/components/Spinner';
import { ApiError } from '@/api/errors';
import { getReservationDetail } from '@/api/reservations';
import type { ReservationDetailResponse } from '@/api/types';
import { useSession } from '@/auth/session';
import { formatDuration, formatPhone, formatToman } from '@/lib/format';
import { errorMessage, strings } from '@/lib/strings';
import { jalaliDayLabel, tehranDateOf, tehranTimeLabel } from '@/lib/time';
import * as pendingReservation from '@/features/booking/pendingReservation';
import { markHasBooked } from '@/pwa/storage';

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
            <Spinner label={strings.payment.verifyingTitle} />
            <p className="text-[0.85rem] text-text-soft">
              {strings.payment.verifyingDescription}
            </p>
          </div>
        ) : state.kind === 'generic' ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <p className="text-[0.98rem] font-bold text-text">
              {strings.payment.genericSuccessTitle}
            </p>
            <p className="text-[0.85rem] text-text-soft">
              {strings.payment.genericSuccessDescription}
            </p>
            <Button onClick={() => navigate('/profile')}>
              {strings.payment.viewReservationsCta}
            </Button>
          </div>
        ) : state.kind === 'timeout' ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <p className="text-[0.85rem] text-text-soft">
              {strings.payment.verifyingTimeoutDescription}
            </p>
            <Button onClick={() => navigate('/profile')}>
              {strings.payment.viewReservationsCta}
            </Button>
          </div>
        ) : state.kind === 'confirmed' ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <p className="text-[0.98rem] font-bold text-text">
              {strings.payment.successTitle}
            </p>
            <p className="text-[0.85rem] text-text-soft">
              {jalaliDayLabel(tehranDateOf(new Date(state.detail.startTime)))} ·{' '}
              {tehranTimeLabel(new Date(state.detail.startTime))}
            </p>
            <p className="text-[0.95rem] font-bold text-text [font-variant-numeric:tabular-nums]">
              {formatDuration(state.detail.totalDurationMin)} ·{' '}
              {formatToman(state.detail.totalPriceRial)}
            </p>
            {state.detail.providerPhone && (
              <a
                href={`tel:${state.detail.providerPhone}`}
                className="text-[0.9rem] font-bold text-accent-hover underline underline-offset-2"
              >
                {strings.payment.providerPhoneLabel} ·{' '}
                {formatPhone(state.detail.providerPhone)}
              </a>
            )}
            <Button onClick={() => navigate('/profile')}>
              {strings.payment.viewReservationsCta}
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
