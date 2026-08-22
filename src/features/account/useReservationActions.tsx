import { useCallback, useState, type ReactNode } from 'react';
import { ApiError } from '@/api/errors';
import {
  cancelReservation,
  disputeReservation,
  reportProviderNoShow,
} from '@/api/reservations';
import { Toast } from '@/components/Toast';
import { errorMessage } from '@/lib/strings';
import { track } from '@/lib/analytics';
import { useToast } from '@/lib/useToast';
import { accountCopy } from '@/features/account/copy';
import { CancelSheet } from '@/features/account/CancelSheet';
import { ConfirmActionSheet } from '@/features/account/ConfirmActionSheet';
import { DisputeSheet } from '@/features/account/DisputeSheet';

export type ReservationActionKind = 'cancel' | 'reportNoShow' | 'dispute';

type Action =
  | { kind: 'idle' }
  | {
      kind: ReservationActionKind;
      id: string;
      busy: boolean;
      error: string | null;
    };

function apiErrorMessage(err: unknown): string {
  return errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN');
}

/**
 * The three destructive things a client can do to a reservation — cancel,
 * report a provider no-show, dispute a no-show mark — plus the sheets that
 * confirm them.
 *
 * Extracted from `ReservationList`, which owned all of it: the state machine,
 * the three async handlers, the toast plumbing and the three sheets, roughly
 * half that component. It had to move because `/reservations/:id` needs the
 * same actions, and the alternative was a second implementation of
 * cancellation — the one flow in this app where a second implementation would
 * mean two different answers to "how much does this cost me".
 *
 * Returns the sheets as an element for the caller to render. That is unusual
 * enough to justify: the sheets are portalled, so where they are rendered does
 * not affect layout, and handing them back keeps their state, their handlers
 * and their markup in one place instead of asking every caller to wire up
 * three components correctly.
 */
export function useReservationActions(onChanged: () => void) {
  const [action, setAction] = useState<Action>({ kind: 'idle' });
  const { toast, show: showToast } = useToast();

  const close = useCallback(() => setAction({ kind: 'idle' }), []);

  const start = useCallback((kind: ReservationActionKind, id: string) => {
    setAction({ kind, id, busy: false, error: null });
  }, []);

  /**
   * Runs one action, holding the sheet open on failure.
   *
   * The sheet must not close on an error: the client needs to see why, and a
   * sheet that vanishes leaves them looking at an unchanged list wondering
   * whether the cancellation went through.
   */
  async function run(
    kind: ReservationActionKind,
    call: (id: string) => Promise<unknown>,
    successToast: string,
  ) {
    if (action.kind !== kind) return;
    const { id } = action;
    setAction({ ...action, busy: true, error: null });
    try {
      await call(id);
      if (kind === 'cancel') {
        track({ name: 'reservation_cancelled', reservationId: id });
      }
      setAction({ kind: 'idle' });
      showToast(successToast);
      onChanged();
    } catch (err) {
      setAction({ ...action, busy: false, error: apiErrorMessage(err) });
    }
  }

  const sheets: ReactNode = (
    <>
      {/* Not a ConfirmActionSheet: cancelling costs money, and how much
          depends on how close the appointment is. The sheet fetches the
          priced preview and shows the tier, the penalty and the refund
          before the client agrees to any of it. */}
      <CancelSheet
        reservationId={action.kind === 'cancel' ? action.id : null}
        busy={action.kind === 'cancel' && action.busy}
        actionError={action.kind === 'cancel' ? action.error : null}
        onConfirm={() =>
          void run('cancel', cancelReservation, accountCopy.cancelSuccessToast)
        }
        onClose={close}
      />

      <ConfirmActionSheet
        open={action.kind === 'reportNoShow'}
        title={accountCopy.noShowSheetTitle}
        body={accountCopy.noShowSheetBody}
        confirmLabel={accountCopy.noShowSheetConfirm}
        confirmingLabel={accountCopy.noShowSheetConfirming}
        backLabel={accountCopy.noShowSheetBack}
        busy={action.kind === 'reportNoShow' && action.busy}
        errorMessage={action.kind === 'reportNoShow' ? action.error : null}
        onConfirm={() =>
          void run(
            'reportNoShow',
            reportProviderNoShow,
            accountCopy.noShowSuccessToast,
          )
        }
        onClose={close}
      />

      {/* Keyed on the id so the textarea resets between two different
          disputes rather than carrying the previous reason over. */}
      <DisputeSheet
        key={action.kind === 'dispute' ? action.id : 'dispute-closed'}
        open={action.kind === 'dispute'}
        submitting={action.kind === 'dispute' && action.busy}
        errorMessage={action.kind === 'dispute' ? action.error : null}
        onSubmit={(reason) =>
          void run(
            'dispute',
            (id) => disputeReservation(id, { reason }),
            accountCopy.disputeSuccessToast,
          )
        }
        onClose={close}
      />

      {toast && <Toast message={toast.message} tone={toast.tone} />}
    </>
  );

  return { start, sheets };
}
