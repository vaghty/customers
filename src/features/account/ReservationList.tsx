import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/Skeleton';
import { Spinner } from '@/components/Spinner';
import { Toast } from '@/components/Toast';
import { ApiError } from '@/api/errors';
import {
  cancelReservation,
  disputeReservation,
  reportProviderNoShow,
} from '@/api/reservations';
import { errorMessage, strings } from '@/lib/strings';
import { ConfirmActionSheet } from '@/features/account/ConfirmActionSheet';
import { DisputeSheet } from '@/features/account/DisputeSheet';
import { ReservationItem } from '@/features/account/ReservationItem';
import { useReservations } from '@/features/account/useReservations';

const TOAST_DURATION_MS = 3500;

type Action =
  | { kind: 'idle' }
  | { kind: 'cancel'; id: string; busy: boolean; error: string | null }
  | { kind: 'reportNoShow'; id: string; busy: boolean; error: string | null }
  | { kind: 'dispute'; id: string; busy: boolean; error: string | null };

interface ToastState {
  message: string;
  tone: 'default' | 'error';
}

function apiErrorMessage(err: unknown): string {
  return errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN');
}

export function ReservationList() {
  const reservations = useReservations();
  const [action, setAction] = useState<Action>({ kind: 'idle' });
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, tone: ToastState['tone'] = 'default') => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      setToast({ message, tone });
      toastTimeoutRef.current = setTimeout(
        () => setToast(null),
        TOAST_DURATION_MS,
      );
    },
    [],
  );

  useEffect(
    () => () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    },
    [],
  );

  function closeAction() {
    setAction({ kind: 'idle' });
  }

  async function confirmCancel() {
    if (action.kind !== 'cancel') return;
    setAction({ ...action, busy: true, error: null });
    try {
      await cancelReservation(action.id);
      closeAction();
      showToast(strings.account.cancelSuccessToast);
      reservations.refetch();
    } catch (err) {
      setAction({ ...action, busy: false, error: apiErrorMessage(err) });
    }
  }

  async function confirmReportNoShow() {
    if (action.kind !== 'reportNoShow') return;
    setAction({ ...action, busy: true, error: null });
    try {
      await reportProviderNoShow(action.id);
      closeAction();
      showToast(strings.account.noShowSuccessToast);
      reservations.refetch();
    } catch (err) {
      setAction({ ...action, busy: false, error: apiErrorMessage(err) });
    }
  }

  async function submitDispute(reason: string) {
    if (action.kind !== 'dispute') return;
    setAction({ ...action, busy: true, error: null });
    try {
      await disputeReservation(action.id, { reason });
      closeAction();
      showToast(strings.account.disputeSuccessToast);
      reservations.refetch();
    } catch (err) {
      setAction({ ...action, busy: false, error: apiErrorMessage(err) });
    }
  }

  if (reservations.loading && reservations.items.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-30 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (reservations.error && reservations.items.length === 0) {
    return (
      <ErrorState
        title={strings.provider.loadErrorTitle}
        description={errorMessage(reservations.error.code)}
        onRetry={reservations.refetch}
        retryLabel={strings.common.retry}
      />
    );
  }

  if (reservations.items.length === 0) {
    return (
      <EmptyState
        title={strings.account.emptyTitle}
        description={strings.account.emptyDescription}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {reservations.items.map((item) => (
        <ReservationItem
          key={item.id}
          item={item}
          onCancel={(id) =>
            setAction({ kind: 'cancel', id, busy: false, error: null })
          }
          onReportNoShow={(id) =>
            setAction({ kind: 'reportNoShow', id, busy: false, error: null })
          }
          onDispute={(id) =>
            setAction({ kind: 'dispute', id, busy: false, error: null })
          }
        />
      ))}

      {reservations.hasMore && (
        <Button
          variant="ghost"
          disabled={reservations.loadingMore}
          onClick={reservations.loadMore}
          className="flex items-center justify-center gap-2"
        >
          {reservations.loadingMore && <Spinner size={1} />}
          {reservations.loadingMore
            ? strings.account.loadingMore
            : strings.account.loadMore}
        </Button>
      )}

      <ConfirmActionSheet
        open={action.kind === 'cancel'}
        title={strings.account.cancelSheetTitle}
        body={strings.account.cancelSheetBody}
        confirmLabel={strings.account.cancelSheetConfirm}
        confirmingLabel={strings.account.cancelSheetConfirming}
        backLabel={strings.account.cancelSheetBack}
        busy={action.kind === 'cancel' && action.busy}
        errorMessage={action.kind === 'cancel' ? action.error : null}
        onConfirm={() => void confirmCancel()}
        onClose={closeAction}
      />

      <ConfirmActionSheet
        open={action.kind === 'reportNoShow'}
        title={strings.account.noShowSheetTitle}
        body={strings.account.noShowSheetBody}
        confirmLabel={strings.account.noShowSheetConfirm}
        confirmingLabel={strings.account.noShowSheetConfirming}
        backLabel={strings.account.noShowSheetBack}
        busy={action.kind === 'reportNoShow' && action.busy}
        errorMessage={action.kind === 'reportNoShow' ? action.error : null}
        onConfirm={() => void confirmReportNoShow()}
        onClose={closeAction}
      />

      <DisputeSheet
        key={action.kind === 'dispute' ? action.id : 'dispute-closed'}
        open={action.kind === 'dispute'}
        submitting={action.kind === 'dispute' && action.busy}
        errorMessage={action.kind === 'dispute' ? action.error : null}
        onSubmit={(reason) => void submitDispute(reason)}
        onClose={closeAction}
      />

      {toast && <Toast message={toast.message} tone={toast.tone} />}
    </div>
  );
}
