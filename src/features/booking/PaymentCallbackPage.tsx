import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { ApiError } from '@/api/errors';
import { verifyPayment } from '@/api/payments';
import type { VerifyPaymentResponse } from '@/api/types';
import { BrandLoader } from '@/components/BrandLoader';
import { Button, Callout, Card } from '@/ui';
import * as pendingReservation from '@/features/booking/pendingReservation';
import { markHasBooked } from '@/pwa/storage';
import { errorMessage } from '@/lib/strings';
import { paymentCopy } from '@/features/booking/paymentCopy';
import { strings } from '@/lib/strings';
import { pageTitle, useHead } from '@/lib/useHead';

/**
 * Which gateway returned the payer.
 *
 * Taken from the URL when present so a future second gateway needs no code
 * change here, and defaulted rather than required: Vandar does not echo a
 * gateway name back, and the server binds one gateway at a time anyway — the
 * segment is for the log line, not for dispatch.
 */
const DEFAULT_GATEWAY = 'vandar';

/** Up to ~30s of retrying a transient verify before handing over to the user. */
const MAX_ATTEMPTS = 6;
const RETRY_DELAY_MS = 5000;

type State =
  | { kind: 'verifying' }
  | { kind: 'done'; result: VerifyPaymentResponse }
  | { kind: 'error'; message: string };

/**
 * Where the payment gateway returns the payer.
 *
 * ── WHY THIS IS A PAGE AND NOT AN API ROUTE ───────────────────────────────
 *
 * Vandar requires `callback_url` to be on the domain registered with them
 * (docs/vandar.md §3.1), and what the payer wants at that moment is to be
 * told what happened — not a 302 through an API host while their browser
 * shows a blank tab. So the gateway returns them here, this page renders
 * immediately, and the verification happens behind it.
 *
 * ── WHAT THIS PAGE IS NOT ALLOWED TO DECIDE ───────────────────────────────
 *
 * Nothing. The `payment_status=OK` in the URL arrived through the payer's own
 * browser and is trivially forgeable; it is forwarded only so the server can
 * recognise an abandoned checkout without a pointless gateway call. Whether a
 * booking is paid is decided by `POST /payments/verify/:gateway`, which asks
 * the gateway server-to-server. This page renders that answer and nothing
 * else (docs/vandar.md §4.2).
 *
 * ── THE THREE OUTCOMES, AND WHY `pending` IS NOT A FAILURE ────────────────
 *
 * `pending` means the gateway could not be reached or answered ambiguously,
 * and a retry is queued server-side. The money may genuinely have been taken.
 * Telling the payer "payment failed" here is the single worst thing this flow
 * can do, because the obvious response is to pay again — so `pending` gets its
 * own screen that says explicitly not to.
 */
export default function PaymentCallbackPage() {
  useHead({ title: pageTitle(strings.head.paymentCallback) });

  const [, navigate] = useLocation();
  const [state, setState] = useState<State>({ kind: 'verifying' });
  const [attempt, setAttempt] = useState(0);

  // Read once, on mount. `window.location` is the only source — wouter's
  // router does not parse the query string, and re-reading it after a
  // navigation would give the wrong answer.
  const params = useRef(new URLSearchParams(window.location.search));

  const verify = useCallback(async () => {
    const search = params.current;
    // `token` is Vandar's name for it; `Authority` is Zarinpal's. Accepting
    // both here costs one line and means this page does not have to change
    // the day the gateway does.
    const token = search.get('token') ?? search.get('Authority') ?? '';
    const paymentStatus =
      search.get('payment_status') ?? search.get('Status') ?? undefined;
    const gateway = search.get('gateway') ?? DEFAULT_GATEWAY;

    if (!token) {
      setState({
        kind: 'done',
        result: { state: 'unknown', reservationId: null, amountRial: null },
      });
      return;
    }

    try {
      const result = await verifyPayment(gateway, {
        token,
        paymentStatus:
          paymentStatus === 'OK' ||
          paymentStatus === 'FAILED' ||
          paymentStatus === 'NOK'
            ? paymentStatus
            : undefined,
      });
      setState({ kind: 'done', result });
    } catch (err) {
      setState({
        kind: 'error',
        message: errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'),
      });
    }
  }, []);

  useEffect(() => {
    void verify();
  }, [verify, attempt]);

  // A queued server-side retry usually settles within seconds, so poll a few
  // times before showing the payer the standing "we are checking" screen.
  // Bounded, because an unbounded poll on a page nobody is watching is just a
  // request loop.
  useEffect(() => {
    if (state.kind !== 'done' || state.result.state !== 'pending') return;
    if (attempt >= MAX_ATTEMPTS) return;
    const timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state, attempt]);

  // On success, hand over to the itemised confirmation. The reservation id
  // comes from the SERVER's answer rather than from the localStorage handoff,
  // which is what makes this work when the gateway returns the payer in a
  // different browser context than the one that started checkout — the iOS
  // installed-PWA case that the handoff never covered.
  useEffect(() => {
    if (state.kind !== 'done' || state.result.state !== 'succeeded') return;
    markHasBooked();
    if (state.result.reservationId) {
      pendingReservation.save(state.result.reservationId);
    }
    navigate('/payment/success', { replace: true });
  }, [state, navigate]);

  useEffect(() => {
    if (state.kind !== 'done' || state.result.state !== 'failed') return;
    navigate('/payment/failure', { replace: true });
  }, [state, navigate]);

  return (
    <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
      <Card className="w-full max-w-[420px] items-center text-center">
        {state.kind === 'verifying' ||
        (state.kind === 'done' &&
          (state.result.state === 'succeeded' ||
            state.result.state === 'failed')) ? (
          <>
            <BrandLoader size={64} label={paymentCopy.verifyingCallbackTitle} />
            <p className="text-[0.98rem] font-bold text-text">
              {paymentCopy.verifyingCallbackTitle}
            </p>
            <p className="text-[0.85rem] text-text-soft">
              {paymentCopy.verifyingCallbackBody}
            </p>
          </>
        ) : state.kind === 'error' ? (
          <>
            <Callout tone="negative" title={paymentCopy.callbackPendingTitle}>
              {state.message}
            </Callout>
            <Button onClick={() => setAttempt((n) => n + 1)}>
              {paymentCopy.callbackRetry}
            </Button>
          </>
        ) : state.result.state === 'pending' ? (
          <>
            <BrandLoader size={64} />
            <p className="text-[0.98rem] font-bold text-text">
              {paymentCopy.callbackPendingTitle}
            </p>
            {/* role=alert, because this is the one outcome where doing the
                obvious thing — paying again — costs the payer real money. */}
            <p role="alert" className="text-[0.85rem] text-text-soft">
              {paymentCopy.callbackPendingBody}
            </p>
            <Button variant="secondary" onClick={() => navigate('/profile?tab=reservations')}>
              {paymentCopy.viewReservationsCta}
            </Button>
          </>
        ) : (
          <>
            <p className="text-[0.98rem] font-bold text-text">
              {paymentCopy.callbackUnknownTitle}
            </p>
            <p className="text-[0.85rem] text-text-soft">
              {paymentCopy.callbackUnknownBody}
            </p>
            <Button onClick={() => navigate('/')}>
              {paymentCopy.backToProviderCta}
            </Button>
          </>
        )}
      </Card>
    </main>
  );
}
