import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, type RouteComponentProps } from 'wouter';
import { Card, CardTitle } from '@/components/Card';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/Skeleton';
import { Toast } from '@/components/Toast';
import { ApiError } from '@/api/errors';
import { getNextAvailable } from '@/api/public';
import {
  confirmReservation,
  createHold,
  releaseHold,
} from '@/api/reservations';
import { useSession } from '@/auth/session';
import { addDays, tehranDateOf } from '@/lib/time';
import { errorMessage, strings } from '@/lib/strings';
import {
  HoldSheet,
  type ActiveHoldSummary,
} from '@/features/booking/HoldSheet';
import { OtpSheet } from '@/features/booking/OtpSheet';
import * as pendingReservation from '@/features/booking/pendingReservation';
import { DayNav } from '@/features/provider-profile/DayNav';
import { Gallery } from '@/features/provider-profile/Gallery';
import { HourGrid } from '@/features/provider-profile/HourGrid';
import { JumpButton } from '@/features/provider-profile/JumpButton';
import { Legend } from '@/features/provider-profile/Legend';
import { ProviderHero } from '@/features/provider-profile/ProviderHero';
import { ReserveBar } from '@/features/provider-profile/ReserveBar';
import { ServicePicker } from '@/features/provider-profile/ServicePicker';
import { usePlatformConfig } from '@/features/provider-profile/usePlatformConfig';
import {
  MAX_BOOKING_HORIZON_DAYS,
  applyHeldRange,
  buildDayRows,
  findFit,
  rowIndexForInstant,
  selectionRowSpan,
} from '@/features/provider-profile/slotMath';
import { useAvailability } from '@/features/provider-profile/useAvailability';
import { useProvider } from '@/features/provider-profile/useProvider';

const TOAST_DURATION_MS = 3500;
const DEFAULT_DURATION_MIN = 30;
/**
 * How many days the jump may walk forward when the slot the server named
 * cannot be placed on the grid.
 *
 * Was 7, which turned a single unplaceable answer into a silent skip of up to
 * a week — the symptom being "next available" landing two or three days past a
 * slot that was bookable today. The server now snaps its answer to the same
 * 30-minute grid this page renders, so a miss means a genuine race (someone
 * booked it in between), and one retry covers that. Anything beyond one is
 * the client second-guessing the server, which is how the days got skipped.
 */
const JUMP_MAX_DAY_ADVANCES = 1;

interface Selection {
  date: string;
  rowIndex: number;
}

interface ActiveHold extends ActiveHoldSummary {
  date: string;
  rowIndex: number;
  rowSpan: number;
}

interface PendingJump {
  targetDate: string;
  anchorTime: string;
  duration: number;
  attemptsLeft: number;
}

interface ToastState {
  message: string;
  tone: 'default' | 'error';
}

type ProviderPageProps = RouteComponentProps<{ username: string }>;

export default function ProviderPage({ params }: ProviderPageProps) {
  const { username } = params;
  const today = useMemo(() => tehranDateOf(new Date()), []);
  const maxDate = useMemo(
    () => addDays(today, MAX_BOOKING_HORIZON_DAYS),
    [today],
  );

  const [date, setDate] = useState(today);
  const [, navigate] = useLocation();
  const platformConfig = usePlatformConfig();
  // Assume payments work until the server says otherwise: a failed config
  // fetch must not silently strip a provider's paid services off the page.
  // The backend refuses the booking authoritatively either way.
  const paymentsEnabled = platformConfig.data?.paymentsEnabled ?? true;

  const [selectedServiceIds, setSelectedServiceIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [selection, setSelection] = useState<Selection | null>(null);
  const [pendingJump, setPendingJump] = useState<PendingJump | null>(null);
  const [jumping, setJumping] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [otpOpen, setOtpOpen] = useState(false);
  const [creatingHold, setCreatingHold] = useState(false);
  const [confirmingHold, setConfirmingHold] = useState(false);
  const [cancellingHold, setCancellingHold] = useState(false);
  const [activeHold, setActiveHold] = useState<ActiveHold | null>(null);

  const session = useSession();
  const provider = useProvider(username);
  const availability = useAvailability(username, date);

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

  // Recorded so the payment-failure page can offer a "back to provider" CTA
  // after the browser returns from the gateway redirect with no page state left.
  useEffect(() => {
    pendingReservation.saveProviderUsername(username);
  }, [username]);

  const services = useMemo(
    () => provider.data?.services ?? [],
    [provider.data],
  );
  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.has(s.id)),
    [services, selectedServiceIds],
  );
  const totalDurationMin = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMin, 0),
    [selectedServices],
  );
  const totalPriceRial = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.priceRial, 0),
    [selectedServices],
  );
  const effectiveDurationMin = totalDurationMin || DEFAULT_DURATION_MIN;

  const rows = useMemo(
    () => (availability.data ? buildDayRows(availability.data, date) : []),
    [availability.data, date],
  );

  // The public API can't distinguish "held by me" from "reserved by anyone"
  // (both collapse into `busy`), so the current user's own in-flight hold is
  // force-rendered yellow client-side, overriding whatever the server says
  // for that row range once the next poll lands.
  const heldRange = useMemo(() => {
    if (!activeHold || activeHold.date !== date) return null;
    return {
      fromIndex: activeHold.rowIndex,
      toIndex: activeHold.rowIndex + activeHold.rowSpan,
    };
  }, [activeHold, date]);
  const displayRows = useMemo(
    () => applyHeldRange(rows, heldRange),
    [rows, heldRange],
  );

  const selectedStartTime = useMemo(() => {
    if (!selection || selection.date !== date) return null;
    // Look up by the absolute `.index` field — the rows array no longer starts
    // at position 0 (it starts at the provider's opening row).
    return rows.find((r) => r.index === selection.rowIndex)?.start ?? null;
  }, [selection, date, rows]);

  function handleChangeDate(nextDate: string) {
    setDate(nextDate);
    setSelection(null);
  }

  function handleToggleService(serviceId: string) {
    const nextIds = new Set(selectedServiceIds);
    if (nextIds.has(serviceId)) nextIds.delete(serviceId);
    else nextIds.add(serviceId);
    setSelectedServiceIds(nextIds);

    if (selection && selection.date === date && availability.data) {
      const nextDuration =
        services
          .filter((s) => nextIds.has(s.id))
          .reduce((sum, s) => sum + s.durationMin, 0) || DEFAULT_DURATION_MIN;
      const fit = findFit(
        rows,
        availability.data.free,
        selection.rowIndex,
        nextDuration,
      );
      if (fit !== selection.rowIndex) {
        setSelection(null);
        showToast(strings.booking.selectionClearedDuration, 'error');
      }
    }
  }

  function handleSelectRow(rowIndex: number) {
    setSelection((current) =>
      current?.rowIndex === rowIndex ? null : { date, rowIndex },
    );
  }

  async function handleJump() {
    if (jumping) return;
    setJumping(true);
    try {
      const result = await getNextAvailable(username, effectiveDurationMin);
      if (result.startTime === null) {
        showToast(strings.booking.jumpNoSlotFound, 'error');
        setJumping(false);
        return;
      }
      const targetDate = tehranDateOf(new Date(result.startTime));
      setSelection(null);
      setPendingJump({
        targetDate,
        anchorTime: result.startTime,
        duration: effectiveDurationMin,
        attemptsLeft: JUMP_MAX_DAY_ADVANCES,
      });
      setDate(targetDate);
    } catch (err) {
      showToast(
        errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'),
        'error',
      );
      setJumping(false);
    }
  }

  function handleReserve() {
    if (session.status === 'anonymous') {
      setOtpOpen(true);
      return;
    }
    void createHoldFlow();
  }

  async function createHoldFlow() {
    if (
      creatingHold ||
      !selection ||
      selection.date !== date ||
      !selectedStartTime
    )
      return;
    setCreatingHold(true);
    try {
      const res = await createHold({
        providerUsername: username,
        serviceIds: Array.from(selectedServiceIds),
        startTime: selectedStartTime.toISOString(),
      });
      if (res.status === 'confirmed') {
        // Free booking: the backend confirmed it on creation because there is
        // nothing to pay. Skip the hold sheet and the gateway entirely and
        // land on the same success screen a paid booking reaches.
        pendingReservation.save(res.id);
        setSelection(null);
        navigate('/payment/success');
        return;
      }

      setActiveHold({
        id: res.id,
        expiresAt: res.expiresAt,
        startTime: selectedStartTime,
        totalDurationMin: res.totalDurationMin,
        totalPriceRial: res.totalPriceRial,
        serviceNames: selectedServices.map((s) => s.name),
        date: selection.date,
        rowIndex: selection.rowIndex,
        rowSpan: selectionRowSpan(res.totalDurationMin),
      });
      // The row's visual now comes from `activeHold`'s override, not from
      // selection — clearing it also makes ReserveBar naturally fall back
      // to its "no time selected" copy while the hold sheet is open.
      setSelection(null);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'UNKNOWN';
      showToast(errorMessage(code), 'error');
      if (code === 'SLOT_UNAVAILABLE' || code === 'SERVICE_NOT_AVAILABLE') {
        setSelection(null);
        availability.refetch();
        if (code === 'SERVICE_NOT_AVAILABLE') provider.refetch();
      }
    } finally {
      setCreatingHold(false);
    }
  }

  async function handleConfirmHold() {
    if (!activeHold || confirmingHold) return;
    setConfirmingHold(true);
    try {
      const res = await confirmReservation(activeHold.id);
      pendingReservation.save(activeHold.id);
      window.location.assign(res.redirectUrl);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'UNKNOWN';
      showToast(errorMessage(code), 'error');
      if (code === 'HOLD_EXPIRED') {
        setActiveHold(null);
        availability.refetch();
      }
    } finally {
      setConfirmingHold(false);
    }
  }

  async function handleCancelHold() {
    if (!activeHold || cancellingHold) return;
    setCancellingHold(true);
    try {
      await releaseHold(activeHold.id);
    } catch (err) {
      if (!(
        err instanceof ApiError && err.code === 'INVALID_STATE_TRANSITION'
      )) {
        showToast(
          errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'),
          'error',
        );
      }
    } finally {
      setCancellingHold(false);
      setActiveHold(null);
      availability.refetch();
    }
  }

  function handleHoldExpired() {
    showToast(strings.errors.HOLD_EXPIRED, 'error');
    setActiveHold(null);
    availability.refetch();
  }

  // Poll/refetch reconciliation: clear a selection that a background
  // availability refresh shows is no longer free. Deferred a microtask so
  // the state update isn't synchronous within the effect body (avoids
  // cascading-render churn on every poll tick).
  useEffect(() => {
    if (!availability.data || !selection || selection.date !== date) return;
    const snapshot = availability.data;
    queueMicrotask(() => {
      const freshRows = buildDayRows(snapshot, date);
      const row = freshRows.find((r) => r.index === selection.rowIndex);
      const stillFits =
        row?.state === 'free' &&
        findFit(
          freshRows,
          snapshot.free,
          selection.rowIndex,
          effectiveDurationMin,
        ) === selection.rowIndex;
      if (!stillFits) {
        setSelection(null);
        showToast(strings.booking.selectionClearedTaken, 'error');
      }
    });
  }, [availability.data, date, effectiveDurationMin, selection, showToast]);

  // Resolves a pending jump once its target day's availability lands,
  // anchoring the scan at the server-confirmed instant with a cross-day
  // fallback loop for the rare case a fit isn't reproducible locally.
  // Deferred a microtask for the same reason as above.
  useEffect(() => {
    if (!pendingJump) return;
    if (availability.error && !availability.data) {
      const error = availability.error;
      queueMicrotask(() => {
        showToast(errorMessage(error.code), 'error');
        setPendingJump(null);
        setJumping(false);
      });
      return;
    }
    if (!availability.data || availability.loading) return;
    if (date !== pendingJump.targetDate) return;
    const snapshot = availability.data;

    queueMicrotask(() => {
      const freshRows = buildDayRows(snapshot, date);
      const anchorIndex = rowIndexForInstant(
        freshRows,
        new Date(pendingJump.anchorTime),
      );
      let fit =
        anchorIndex >= 0
          ? findFit(freshRows, snapshot.free, anchorIndex, pendingJump.duration)
          : null;
      if (fit === null) {
        fit = findFit(freshRows, snapshot.free, 0, pendingJump.duration);
      }

      if (fit !== null) {
        setSelection({ date, rowIndex: fit });
        setPendingJump(null);
        setJumping(false);
        return;
      }

      if (pendingJump.attemptsLeft <= 0) {
        showToast(strings.booking.jumpNoSlotFound, 'error');
        setPendingJump(null);
        setJumping(false);
        return;
      }

      const nextDate = addDays(date, 1);
      setPendingJump({
        ...pendingJump,
        targetDate: nextDate,
        attemptsLeft: pendingJump.attemptsLeft - 1,
      });
      setDate(nextDate);
    });
  }, [
    availability.data,
    availability.loading,
    availability.error,
    date,
    pendingJump,
    showToast,
  ]);

  if (provider.error) {
    const isNotFound =
      provider.error.code === 'PROVIDER_NOT_FOUND' ||
      provider.error.status === 404;
    return (
      <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
        <ErrorState
          title={
            isNotFound
              ? strings.common.notFoundTitle
              : strings.provider.loadErrorTitle
          }
          description={errorMessage(provider.error.code)}
          onRetry={isNotFound ? undefined : provider.refetch}
          retryLabel={isNotFound ? undefined : strings.common.retry}
        />
      </main>
    );
  }

  return (
    <main className="relative flex-1">
      <div className="mx-auto grid w-full max-w-[1080px] gap-[1.1rem] p-[clamp(1rem,4vw,2.5rem)] pb-[calc(84px+1.5rem+env(safe-area-inset-bottom))] min-[960px]:grid-cols-[380px_1fr] min-[960px]:items-start min-[960px]:gap-[1.5rem] min-[960px]:pb-[clamp(1rem,4vw,2.5rem)] min-[960px]:[grid-template-areas:'profile_calendar'_'services_calendar'_'gallery_calendar']">
        {provider.loading || !provider.data ? (
          <HeroSkeleton
            className="min-[960px]:[grid-area:profile]"
            delay={0.02}
          />
        ) : (
          <ProviderHero
            provider={provider.data}
            delay={0.02}
            className="min-[960px]:[grid-area:profile]"
          />
        )}

        {!paymentsEnabled &&
          provider.data?.services.some((s) => s.priceRial > 0) && (
            <p
              role="status"
              className="rounded-md border border-held/40 bg-held-bg px-3 py-2.5 text-[0.82rem] leading-relaxed text-held min-[960px]:[grid-area:services]"
            >
              {strings.payments.disabledBanner}
            </p>
          )}

        {provider.loading || !provider.data ? (
          <ServicePickerSkeleton
            className="min-[960px]:[grid-area:services]"
            delay={0.08}
          />
        ) : (
          <ServicePicker
            services={provider.data.services}
            selectedIds={selectedServiceIds}
            onToggle={handleToggleService}
            paymentsEnabled={paymentsEnabled}
            delay={0.08}
            className="min-[960px]:[grid-area:services]"
          />
        )}

        {/* Booking column. From 960px the reserve panel sits inline under the
            calendar instead of the phone's fixed bottom bar. Deliberately NOT
            sticky: this column can exceed the viewport height, and a sticky
            box taller than the viewport strands its own bottom — the reserve
            button — permanently off-screen. */}
        <div className="flex flex-col gap-[1.1rem] min-[960px]:[grid-area:calendar]">
          <Card delay={0.14}>
            <CardTitle>{strings.booking.calendarCardTitle}</CardTitle>
            <DayNav
              date={date}
              minDate={today}
              maxDate={maxDate}
              onChangeDate={handleChangeDate}
            />
            <JumpButton
              totalDurationMin={totalDurationMin}
              loading={jumping}
              onJump={() => {
                void handleJump();
              }}
            />
            {availability.error && !availability.data ? (
              <ErrorState
                title={strings.provider.loadErrorTitle}
                description={errorMessage(availability.error.code)}
                onRetry={availability.refetch}
                retryLabel={strings.common.retry}
              />
            ) : availability.loading || !availability.data ? (
              <HourGridSkeleton />
            ) : (
              <HourGrid
                rows={displayRows}
                date={date}
                selection={selection}
                selectionDurationMin={effectiveDurationMin}
                onSelectRow={handleSelectRow}
              />
            )}
            <Legend />
          </Card>

          <ReserveBar
            selectedServiceCount={selectedServices.length}
            totalDurationMin={totalDurationMin}
            totalPriceRial={totalPriceRial}
            selectedTime={selectedStartTime}
            onReserve={handleReserve}
            loading={creatingHold}
          />
        </div>

        {/* Portfolio sits after the booking controls on mobile — supporting
            content must not push the calendar below the fold. */}
        {provider.data && (
          <Gallery
            photos={provider.data.photos}
            providerName={provider.data.displayName}
            delay={0.18}
            className="min-[960px]:[grid-area:gallery]"
          />
        )}
      </div>

      <OtpSheet
        open={otpOpen}
        onClose={() => setOtpOpen(false)}
        onSuccess={() => {
          setOtpOpen(false);
          void createHoldFlow();
        }}
      />
      <HoldSheet
        open={activeHold !== null}
        hold={activeHold}
        confirming={confirmingHold}
        cancelling={cancellingHold}
        onConfirm={() => void handleConfirmHold()}
        onCancel={() => void handleCancelHold()}
        onExpire={handleHoldExpired}
      />

      {toast && <Toast message={toast.message} tone={toast.tone} />}
    </main>
  );
}

interface SkeletonCardProps {
  className?: string;
  delay?: number;
}

/** Mirrors ProviderHero's exact geometry so the swap causes no layout shift. */
function HeroSkeleton({ className, delay }: SkeletonCardProps) {
  return (
    <Card flush className={`overflow-hidden ${className ?? ''}`} delay={delay}>
      <Skeleton className="h-[7.5rem] w-full rounded-none sm:h-[9rem]" />
      <div className="px-[1.4rem] pb-[1.35rem]">
        <div className="-mt-9 mb-3">
          <Skeleton
            circle
            className="h-[4.5rem] w-[4.5rem] border-4 border-card-solid"
          />
        </div>
        <Skeleton className="h-[1.35rem] w-[60%]" />
        <div className="mt-2 flex gap-2">
          <Skeleton className="h-[1.4rem] w-[5.5rem] rounded-full" />
          <Skeleton className="h-[1.4rem] w-[7rem] rounded-full" />
        </div>
        <Skeleton className="mt-2.5 h-[0.82rem] w-[70%]" />
        <div className="mt-3 space-y-2 border-t border-hair pt-3">
          <Skeleton className="h-[0.88rem] w-full" />
          <Skeleton className="h-[0.88rem] w-[80%]" />
        </div>
      </div>
    </Card>
  );
}

function ServicePickerSkeleton({ className, delay }: SkeletonCardProps) {
  return (
    <Card className={className} delay={delay}>
      <CardTitle>{strings.services.cardTitle}</CardTitle>
      <div className="flex flex-col gap-1.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-[0.7rem] px-3 py-3">
            <Skeleton className="h-[1.15rem] w-[1.15rem] flex-none rounded-[5px]" />
            <div className="flex flex-1 flex-col gap-1">
              <Skeleton className="h-[0.95rem] w-[60%]" />
              <Skeleton className="h-[0.78rem] w-[3rem]" />
            </div>
            <Skeleton className="h-[0.95rem] w-[6rem] flex-none" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-[0.9rem] h-[0.85rem] w-[50%]" />
    </Card>
  );
}

function HourGridSkeleton() {
  return (
    <div className="max-h-[340px] overflow-hidden min-[960px]:max-h-[480px]">
      {Array.from({ length: 10 }, (_, i) => (
        <Skeleton
          key={i}
          className="my-[0.16rem] ms-[3.3rem] h-[1.6rem] rounded-[8px]"
        />
      ))}
    </div>
  );
}
