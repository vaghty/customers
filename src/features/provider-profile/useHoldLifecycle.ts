import { useCallback } from 'react';
import { ApiError } from '@/api/errors';
import { confirmReservation, createHold, releaseHold } from '@/api/reservations';
import { clearReferral, referralTokenFor } from '@/features/booking/referral';
import type { PublicService } from '@/api/types';
import { selectionRowSpan } from '@/domain/availability';
import type { BookingAction, BookingState } from '@/features/provider-profile/bookingMachine';
import { errorMessage, strings } from '@/lib/strings';
import { track } from '@/lib/analytics';
import type { ToastTone } from '@/lib/useToast';
import * as pendingReservation from '@/features/booking/pendingReservation';

interface HoldLifecycleArgs {
  username: string;
  state: BookingState;
  dispatch: (action: BookingAction) => void;
  /** The row the client picked, resolved to a real instant. */
  selectedStartTime: Date | null;
  selectedServices: PublicService[];
  /** The server's price for the basket; supplies the chosen deposit. */
  depositRial: number | null;
  /**
   * Ask the server to take this booking from the client's credit.
   *
   * A boolean, not an amount — the server decides how much applies, and
   * ignores the request entirely when the balance is short. The response's
   * `money.walletAppliedRial` is the only truthful answer about what happened.
   */
  useWalletCredit: boolean;
  authenticated: boolean;
  showToast: (message: string, tone?: ToastTone) => void;
  refetchAvailability: () => void;
  refetchProvider: () => void;
  navigate: (to: string) => void;
}

/**
 * The four network calls that move a booking: create, confirm, release, expire.
 *
 * Everything here is an EFFECT. The reducer decides what the booking is; this
 * decides what to ask the server for and how to react to the answer. Keeping
 * that split is what makes the reducer testable without a fetch mock, and it is
 * why every branch below ends in a `dispatch` rather than in local state.
 *
 * Errors are handled by code, not by message, because three of them mean the
 * page's data is now wrong and not merely that an action failed:
 * SLOT_UNAVAILABLE and SERVICE_NOT_AVAILABLE invalidate what is on screen, and
 * HOLD_EXPIRED means the hold the sheet is describing no longer exists.
 */
export function useHoldLifecycle({
  username,
  state,
  dispatch,
  selectedStartTime,
  selectedServices,
  depositRial,
  useWalletCredit,
  authenticated,
  showToast,
  refetchAvailability,
  refetchProvider,
  navigate,
}: HoldLifecycleArgs) {
  const { selection, date, selectedServiceIds, phase, hold } = state;

  const create = useCallback(async () => {
    if (phase === 'creating') return;
    if (!selection || selection.date !== date || !selectedStartTime) return;

    dispatch({ type: 'holdRequested' });
    const referralToken = referralTokenFor(username);
    try {
      const res = await createHold({
        providerUsername: username,
        serviceIds: Array.from(selectedServiceIds),
        startTime: selectedStartTime.toISOString(),
        // Omitted while the client has not moved the slider, which the server
        // reads as "exactly the floor". Sending the quoted floor explicitly
        // would be equivalent today and wrong the moment credibility changes
        // the floor between the quote and the hold — the server should apply
        // the floor it believes in, not the one this tab last saw.
        ...(depositRial !== null ? { depositRial } : {}),
        // Only sent when asked for. An absent flag and `false` mean the same
        // thing to the server, but omitting it keeps the request honest about
        // what the client actually requested.
        ...(useWalletCredit ? { useWalletCredit: true } : {}),
        // The provider's own link, if the client arrived through one. Read at
        // send time rather than captured into state on mount: on iOS the
        // gateway hand-off can reload this page between arrival and booking,
        // and a token held only in React state would not survive it. Scoped
        // to this username, so a link followed to one salon never rides along
        // on a booking with another.
        ...(referralToken !== null ? { deeplinkToken: referralToken } : {}),
      });

      // The reservation now carries whatever attribution the server decided,
      // so the token has done its job. Cleared here rather than on the
      // success screen: a client who books twice in one tab followed the link
      // once, and only the arrival it brought is the provider's to claim.
      clearReferral();

      if (res.status === 'confirmed') {
        // Nothing left to pay, so the backend confirmed it on creation —
        // either the services were free, or the client's credit covered the
        // whole payable amount. Both skip the hold sheet and the gateway and
        // land on the same success screen a card booking reaches.
        pendingReservation.save(res.id);
        track({
          name: 'hold_created',
          providerUsername: username,
          reservationId: res.id,
          payableNowRial: res.money.payableNowRial,
        });
        // A free booking never reaches the gateway, so the funnel would show
        // it as an abandoned checkout unless success is recorded here too.
        track({ name: 'payment_succeeded', reservationId: res.id });
        dispatch({ type: 'holdRejected' });
        dispatch({ type: 'selectionInvalidated' });
        navigate('/payment/success');
        return;
      }

      track({
        name: 'hold_created',
        providerUsername: username,
        reservationId: res.id,
        payableNowRial: res.money.payableNowRial,
      });

      dispatch({
        type: 'holdCreated',
        hold: {
          id: res.id,
          expiresAt: res.expiresAt,
          startTime: selectedStartTime,
          totalDurationMin: res.totalDurationMin,
          totalPriceRial: res.totalPriceRial,
          // The priced breakdown, straight from the hold response. The sheet
          // quotes `money.payableNowRial`, which is the deposit plus the
          // guarantee fee — not `totalPriceRial`, which is what the salon
          // charges in total and is roughly three times larger.
          money: res.money,
          serviceNames: selectedServices.map((s) => s.name),
          date: selection.date,
          rowIndex: selection.rowIndex,
          rowSpan: selectionRowSpan(res.totalDurationMin),
        },
      });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'UNKNOWN';
      showToast(errorMessage(code), 'error');
      dispatch({ type: 'holdRejected' });
      if (code === 'SLOT_UNAVAILABLE' || code === 'SERVICE_NOT_AVAILABLE') {
        dispatch({ type: 'selectionInvalidated' });
        refetchAvailability();
        if (code === 'SERVICE_NOT_AVAILABLE') refetchProvider();
      }
    }
  }, [
    phase,
    selection,
    date,
    selectedStartTime,
    dispatch,
    username,
    selectedServiceIds,
    depositRial,
    useWalletCredit,
    selectedServices,
    navigate,
    showToast,
    refetchAvailability,
    refetchProvider,
  ]);

  /** The reserve button. Anonymous clients identify themselves first. */
  const requestHold = useCallback(() => {
    if (!authenticated) {
      dispatch({ type: 'authRequested' });
      return;
    }
    void create();
  }, [authenticated, dispatch, create]);

  const confirm = useCallback(async () => {
    if (!hold || phase === 'confirming') return;
    dispatch({ type: 'confirmRequested' });
    try {
      const res = await confirmReservation(hold.id);
      pendingReservation.save(hold.id);
      track({ name: 'checkout_started', reservationId: hold.id });
      window.location.assign(res.redirectUrl);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'UNKNOWN';
      showToast(errorMessage(code), 'error');
      if (code === 'HOLD_EXPIRED') {
        dispatch({ type: 'holdEnded' });
        refetchAvailability();
      } else {
        dispatch({ type: 'confirmRejected' });
      }
    }
  }, [hold, phase, dispatch, showToast, refetchAvailability]);

  const release = useCallback(async () => {
    if (!hold || phase === 'releasing') return;
    dispatch({ type: 'releaseRequested' });
    try {
      await releaseHold(hold.id);
    } catch (err) {
      // A hold the server has already reaped is not a failure to report — the
      // client wanted it gone and it is gone.
      if (!(err instanceof ApiError && err.code === 'INVALID_STATE_TRANSITION')) {
        showToast(
          errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'),
          'error',
        );
      }
    } finally {
      track({ name: 'hold_released', reservationId: hold.id });
      dispatch({ type: 'holdEnded' });
      refetchAvailability();
    }
  }, [hold, phase, dispatch, showToast, refetchAvailability]);

  const expire = useCallback(() => {
    if (hold) track({ name: 'hold_expired', reservationId: hold.id });
    showToast(strings.errors.HOLD_EXPIRED, 'error');
    dispatch({ type: 'holdEnded' });
    refetchAvailability();
  }, [hold, showToast, dispatch, refetchAvailability]);

  return { requestHold, create, confirm, release, expire };
}
