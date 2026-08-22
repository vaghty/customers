import { lazy, Suspense, useMemo, useState } from 'react';
import { useLocation, type RouteComponentProps } from 'wouter';
import { ApiError } from '@/api/errors';
import { getReservationDetail } from '@/api/reservations';
import type { ReservationDetailResponse } from '@/api/types';
import { useResource, mutate } from '@/application/resource';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/Skeleton';
import { Toast } from '@/components/Toast';
import { useSession } from '@/auth/session';
import { formatDuration, formatPhone, formatToman } from '@/domain/money';
import { jalaliDayLabel, tehranDateOf, tehranTimeLabel } from '@/domain/time';
import { errorMessage, strings } from '@/lib/strings';
import { pageTitle, useHead } from '@/lib/useHead';
import { useToast } from '@/lib/useToast';
import { track } from '@/lib/analytics';
import { accountCopy } from '@/features/account/copy';
import { AddToCalendarButton } from '@/features/account/AddToCalendarButton';
import { DirectionsLink } from '@/features/account/DirectionsLink';
import { StatusChip } from '@/features/account/StatusChip';
import { ReviewPrompt } from '@/features/reviews/ReviewPrompt';
import { useReservationActions } from '@/features/account/useReservationActions';
import { Button, Card, CardEyebrow, CardTitle, MoneyBreakdown } from '@/ui';

const RescheduleSheet = lazy(() =>
  import('@/features/account/RescheduleSheet').then((m) => ({
    default: m.RescheduleSheet,
  })),
);

type Props = RouteComponentProps<{ id: string }>;

/**
 * `/reservations/:id` — one booking, in full.
 *
 * Until this route existed the list item was the only view of a reservation,
 * so its money was a single line, its actions were crammed into a card footer,
 * and there was nowhere to put anything else — no receipt, no directions, no
 * reschedule, no calendar export. Those all live here now, and
 * `ReservationItem` goes back to being a summary that links to it.
 */
export default function ReservationDetailPage({ params }: Props) {
  const { id } = params;
  const [, navigate] = useLocation();
  const session = useSession();
  const { toast, show: showToast } = useToast();
  const [rescheduling, setRescheduling] = useState(false);
  const actions = useReservationActions(() => mutate(`/reservations/${id}`));

  // Captured once per mount rather than read during render. Beyond satisfying
  // the purity rule, it is the behaviour we want: whether a booking is
  // "upcoming" must not flip between two renders of the same screen and take
  // the reschedule button with it.
  const now = useMemo(() => new Date(), []);

  const detail = useResource<ReservationDetailResponse>(
    session.status === 'authenticated' ? `/reservations/${id}` : null,
    () => getReservationDetail(id),
    { staleMs: 15_000, enabled: session.status === 'authenticated' },
  );

  const data = detail.data;

  useHead({
    title: pageTitle(
      data
        ? `${accountCopy.detailTitle} — ${data.providerDisplayName}`
        : accountCopy.detailTitle,
    ),
  });

  const calendarEvent = useMemo(() => {
    if (!data) return null;
    return {
      uid: `${data.id}@vaghty.com`,
      title: `${strings.brand.wordmark} — ${data.providerDisplayName}`,
      start: new Date(data.startTime),
      end: new Date(data.endTime),
      description: data.lineItems.map((item) => item.name).join('، '),
      location: data.providerAddress ?? undefined,
      url: `${window.location.origin}/${data.providerUsername}`,
    };
  }, [data]);

  if (session.status === 'anonymous') {
    navigate(`/login?next=/reservations/${id}`, { replace: true });
    return null;
  }

  if (detail.error) {
    return (
      <main className="mx-auto w-full max-w-[560px] p-[clamp(1rem,4vw,2.5rem)]">
        <ErrorState
          title={accountCopy.detailLoadError}
          description={errorMessage(
            detail.error instanceof ApiError ? detail.error.code : 'UNKNOWN',
          )}
          onRetry={() => mutate(`/reservations/${id}`)}
          retryLabel={strings.common.retry}
        />
      </main>
    );
  }

  if (detail.isLoading || !data) {
    return (
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 p-[clamp(1rem,4vw,2.5rem)]">
        <Skeleton className="h-40 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </main>
    );
  }

  const start = new Date(data.startTime);
  const end = new Date(data.endTime);
  // The union is widened for providers/admins; a client is only ever served
  // the client shape.
  const money = data.money;
  const upcoming = start.getTime() > now.getTime();
  const canReschedule = data.status === 'confirmed' && upcoming;

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 p-[clamp(1rem,4vw,2.5rem)]">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <CardTitle>{data.providerDisplayName}</CardTitle>
          <StatusChip status={data.status} />
        </div>

        <div>
          <CardEyebrow>{accountCopy.detailWhen}</CardEyebrow>
          <p className="text-[0.95rem] font-bold text-text [font-variant-numeric:tabular-nums]">
            {jalaliDayLabel(tehranDateOf(start))} · {tehranTimeLabel(start)}–
            {tehranTimeLabel(end)}
          </p>
          <p className="text-[0.82rem] text-text-faint">
            {formatDuration(data.totalDurationMin)}
          </p>
        </div>

        <div>
          <CardEyebrow>{accountCopy.detailServices}</CardEyebrow>
          <ul className="flex flex-col gap-1">
            {data.lineItems.map((item, index) => (
              <li
                key={`${item.name}-${index}`}
                className="flex items-baseline justify-between gap-3 text-[0.88rem]"
              >
                <span className="text-text">{item.name}</span>
                <span className="text-text-soft [font-variant-numeric:tabular-nums]">
                  {formatToman(item.priceRial)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* The phone number only exists once the booking is confirmed — that
            contact exchange is part of the product's promise, so it gets a real
            affordance rather than being printed as text. */}
        {data.providerPhone && (
          <a
            href={`tel:${data.providerPhone}`}
            className="text-[0.88rem] font-bold text-accent-hover underline underline-offset-2"
          >
            {accountCopy.callProviderLabel} · {formatPhone(data.providerPhone)}
          </a>
        )}
      </Card>

      {data.providerAddress && (
        <Card>
          <CardTitle>{accountCopy.detailWhere}</CardTitle>
          <p className="text-[0.88rem] leading-relaxed text-text-soft">
            {data.providerAddress}
          </p>
          <DirectionsLink address={data.providerAddress} />
        </Card>
      )}

      <Card>
        <CardTitle>{accountCopy.detailMoney}</CardTitle>
        <MoneyBreakdown
          lines={[
            { label: strings.money.servicePrice, rial: money.totalPriceRial },
            { label: strings.money.deposit, rial: money.depositRial },
            { label: strings.money.guaranteeFee, rial: money.guaranteeFeeRial },
            {
              label: strings.money.payableNow,
              rial: money.payableNowRial,
              kind: 'total',
              hideWhenZero: false,
            },
          ]}
          note={
            money.remainderRial > 0
              ? strings.money.remainderNote(formatToman(money.remainderRial))
              : strings.money.fullyPrepaidNote
          }
        />
      </Card>

      {/* Only after a visit that actually happened. The server enforces the
          same rule; this keeps the prompt off screens where it would be
          rejected. */}
      {data.status === 'completed' && (
        <ReviewPrompt
          reservationId={data.id}
          onSubmitted={() => mutate(`/reservations/${id}`)}
        />
      )}

      <div className="flex flex-wrap gap-2">
        {upcoming && calendarEvent && (
          <AddToCalendarButton event={calendarEvent} />
        )}
        {canReschedule && (
          <Button variant="secondary" onClick={() => setRescheduling(true)}>
            {accountCopy.detailReschedule}
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={() => navigate(`/${data.providerUsername}`)}
        >
          {accountCopy.detailRebook}
        </Button>
        {/* The destructive actions, in the same sheets the list uses. Which
            ones apply is a function of status and time — the same rule
            ReservationItem encodes, and the reason it lives in one place. */}
        {data.status === 'confirmed' && (
          <Button
            variant="secondary"
            onClick={() => actions.start('cancel', data.id)}
          >
            {accountCopy.cancelAction}
          </Button>
        )}
        {data.status === 'confirmed' && !upcoming && (
          <Button
            variant="secondary"
            onClick={() => actions.start('reportNoShow', data.id)}
          >
            {accountCopy.reportNoShowAction}
          </Button>
        )}
        {data.status === 'no_show_client' && (
          <Button
            variant="secondary"
            onClick={() => actions.start('dispute', data.id)}
          >
            {accountCopy.disputeAction}
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={() => navigate('/profile?tab=reservations')}
        >
          {accountCopy.detailBack}
        </Button>
      </div>

      {actions.sheets}

      <Suspense fallback={null}>
        {rescheduling && (
          <RescheduleSheet
            open
            reservationId={data.id}
            providerUsername={data.providerUsername}
            durationMin={data.totalDurationMin}
            onClose={() => setRescheduling(false)}
            onRescheduled={() => {
              setRescheduling(false);
              track({ name: 'reservation_rescheduled', reservationId: id });
              // Both the detail and the list are now wrong. Invalidating the
              // prefix catches the paginated list keys too.
              mutate(`/reservations/${id}`);
              mutate('/clients/me/reservations');
              showToast(accountCopy.rescheduleDone);
            }}
          />
        )}
      </Suspense>

      {toast && <Toast message={toast.message} tone={toast.tone} />}
    </main>
  );
}
