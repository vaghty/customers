import { lazy, Suspense, useEffect, useMemo, useReducer, useState } from 'react';
import { useLocation, type RouteComponentProps } from 'wouter';
import { ErrorState } from '@/components/ErrorState';
import { Toast } from '@/components/Toast';
import { useSession } from '@/auth/session';
import { addDays, tehranDateOf } from '@/domain/time';
import { applyHeldRange, MAX_BOOKING_HORIZON_DAYS } from '@/domain/availability';
import {
  bookingReducer,
  initialBookingState,
} from '@/features/provider-profile/bookingMachine';
import { errorMessage, strings } from '@/lib/strings';
import { useToast } from '@/lib/useToast';
import { track } from '@/lib/analytics';
import { pageTitle, useHead } from '@/lib/useHead';
import { assetUrl } from '@/lib/env';
import { useQuote } from '@/features/booking/useQuote';
import * as pendingReservation from '@/features/booking/pendingReservation';
import { captureReferral } from '@/features/booking/referral';
import { DayNav } from '@/features/provider-profile/DayNav';
import { DepositCard } from '@/features/provider-profile/DepositCard';
import { useWalletBalance } from '@/features/booking/useWalletBalance';
import { WalletPayOption } from '@/features/booking/WalletPayOption';
import { ReviewList } from '@/features/reviews/ReviewList';
import { Gallery } from '@/features/provider-profile/Gallery';
import { toToman } from '@/domain/money';
import { HourGrid } from '@/features/provider-profile/HourGrid';
import { JumpButton } from '@/features/provider-profile/JumpButton';
import { Legend } from '@/features/provider-profile/Legend';
import { ProviderHero } from '@/features/provider-profile/ProviderHero';
import { ReserveBar } from '@/features/provider-profile/ReserveBar';
import { ServicePicker } from '@/features/provider-profile/ServicePicker';
import {
  HeroSkeleton,
  HourGridSkeleton,
  ServicePickerSkeleton,
} from '@/features/provider-profile/ProviderSkeletons';
import { useAvailability } from '@/features/provider-profile/useAvailability';
import { useBookingSelection } from '@/features/provider-profile/useBookingSelection';
import { useHoldLifecycle } from '@/features/provider-profile/useHoldLifecycle';
import { useJumpToNext } from '@/features/provider-profile/useJumpToNext';
import { usePlatformConfig } from '@/features/provider-profile/usePlatformConfig';
import { useProvider } from '@/features/provider-profile/useProvider';
import { useSlotReconciliation } from '@/features/provider-profile/useSlotReconciliation';
import { Card, CardTitle } from '@/ui';

/**
 * Mounted only once they can actually be open, so a visitor who never taps
 * «رزرو» never downloads either chunk.
 */
const HoldSheet = lazy(() =>
  import('@/features/booking/HoldSheet').then((m) => ({ default: m.HoldSheet })),
);
const OtpSheet = lazy(() =>
  import('@/features/booking/OtpSheet').then((m) => ({ default: m.OtpSheet })),
);

type ProviderPageProps = RouteComponentProps<{ username: string }>;

/**
 * `/{username}` — the page every shared link lands on.
 *
 * Composition and layout only. The booking state machine lives in
 * `domain/bookingMachine.ts`; the network effects live in the four hooks below.
 * That split is deliberate and recent: this file used to carry twelve
 * `useState` calls and five interlocking effects, so the legal transitions of
 * the app's revenue path existed only as the order the handlers happened to be
 * written in, and none of it could be tested without rendering.
 */
export default function ProviderPage({ params }: ProviderPageProps) {
  const { username } = params;
  const [, navigate] = useLocation();
  const session = useSession();
  const { toast, show: showToast } = useToast();

  const today = useMemo(() => tehranDateOf(new Date()), []);
  const maxDate = useMemo(
    () => addDays(today, MAX_BOOKING_HORIZON_DAYS),
    [today],
  );

  const provider = useProvider(username);
  const platformConfig = usePlatformConfig();
  // Assume payments work until the server says otherwise: a failed config
  // fetch must not silently strip a provider's paid services off the page.
  // The backend refuses the booking authoritatively either way.
  const paymentsEnabled = platformConfig.data?.paymentsEnabled ?? true;

  const services = useMemo(() => provider.data?.services ?? [], [provider.data]);

  // The reducer is held here rather than inside `useBookingSelection` for one
  // structural reason: availability is fetched for `state.date`, so the state
  // must exist before the fetch, and every derivation must come after it.
  const [state, dispatch] = useReducer(
    bookingReducer,
    today,
    initialBookingState,
  );
  const availability = useAvailability(username, state.date);
  const booking = useBookingSelection({
    state,
    dispatch,
    services,
    availability: availability.data,
    showToast,
  });

  /**
   * The basket priced by the server: floor, guarantee fee, payable-now and
   * remainder. Fetched as soon as any service is picked — before a slot is
   * chosen — so the reserve bar can state the amount the client will actually
   * be charged instead of the service price, which is not what the gateway
   * takes.
   */
  const quote = useQuote(
    username,
    Array.from(state.selectedServiceIds),
    state.selectedServiceIds.size > 0,
  );

  /**
   * Whether the client asked to pay from credit. Off by default: spending a
   * balance should be a decision, not something that happens because a box
   * was already ticked.
   */
  const [useWalletCredit, setUseWalletCredit] = useState(false);
  const wallet = useWalletBalance(session.status === 'authenticated');
  const balanceRial = wallet.data?.balanceRial ?? 0;
  const payableNowRial = quote.quote?.payableNowRial ?? 0;
  // The server ignores the flag when the balance is short, but sending it
  // anyway would leave the checkbox looking honoured when it was not.
  const walletCovers = balanceRial > 0 && balanceRial >= payableNowRial;

  const hold = useHoldLifecycle({
    username,
    state,
    dispatch,
    selectedStartTime: booking.selectedStartTime,
    selectedServices: booking.selectedServices,
    depositRial: quote.quote?.depositRial ?? null,
    useWalletCredit: useWalletCredit && walletCovers,
    authenticated: session.status !== 'anonymous',
    showToast,
    refetchAvailability: availability.refetch,
    refetchProvider: provider.refetch,
    navigate,
  });

  const { jump } = useJumpToNext({
    username,
    state,
    dispatch,
    availability: availability.data,
    availabilityLoading: availability.loading,
    availabilityError: availability.error,
    effectiveDurationMin: booking.effectiveDurationMin,
    showToast,
  });

  useSlotReconciliation({
    state,
    dispatch,
    availability: availability.data,
    effectiveDurationMin: booking.effectiveDurationMin,
    showToast,
  });

  /**
   * The head for this route — the only page in the app with a per-instance
   * identity, and the one whose link is the product's entire distribution
   * mechanism.
   *
   * The cover photo doubles as the OG image: it is already fetched with
   * priority for the hero, and it is the picture a client is choosing on.
   *
   * ⚠️ Crawlers that do not run JavaScript never see any of this — see the
   * note in lib/head.ts. The edge rule (W2-5) is what makes Telegram and
   * WhatsApp render it.
   */
  const head = useMemo(() => {
    const data = provider.data;
    if (!data) return null;
    const cover = [...data.photos].sort((a, b) => a.sortOrder - b.sortOrder)[0];
    const image = cover ? assetUrl(cover.url) : undefined;
    const category = strings.provider.categoryLabel[data.category];
    const description =
      data.bio?.trim() ||
      strings.head.providerDescription(data.displayName, category);

    return {
      title: pageTitle(strings.head.provider(data.displayName)),
      description,
      image,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: data.displayName,
        description,
        ...(image ? { image } : {}),
        ...(data.address ? { address: data.address } : {}),
        url: window.location.href,
        // Services as an offer catalogue: this is what lets a search engine
        // show a price range under the result rather than just a title.
        makesOffer: data.services.map((service) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: service.name },
          // Rial → Toman through the single converter, so an analytics
          // price can never disagree with the price on screen.
          price: toToman(service.priceRial),
          priceCurrency: 'IRR',
        })),
      },
    };
  }, [provider.data]);

  useHead(head);

  // Recorded so the payment-failure page can offer a "back to provider" CTA
  // after the browser returns from the gateway redirect with no page state left.
  useEffect(() => {
    pendingReservation.saveProviderUsername(username);
  }, [username]);

  // `?ref=` is the provider's own 0%-commission link. Captured here — the one
  // page every shared link lands on — and read again at the moment the hold
  // is created, because the OTP sheet and the gateway redirect sit in
  // between and neither preserves component state.
  useEffect(() => {
    captureReferral(username);
  }, [username]);

  // Top of the funnel. Keyed on username rather than on the profile response,
  // so a view is counted even when the profile fails to load — an unreachable
  // provider page is exactly the kind of thing the funnel should surface.
  useEffect(() => {
    track({ name: 'provider_viewed', providerUsername: username });
  }, [username]);

  // The public API can't distinguish "held by me" from "reserved by anyone"
  // (both collapse into `busy`), so the current user's own in-flight hold is
  // force-rendered yellow client-side, overriding whatever the server says
  // for that row range once the next poll lands.
  const displayRows = useMemo(
    () => applyHeldRange(booking.rows, booking.heldRange),
    [booking.rows, booking.heldRange],
  );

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
          <HeroSkeleton className="min-[960px]:[grid-area:profile]" delay={0.02} />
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
            selectedIds={state.selectedServiceIds}
            onToggle={booking.toggleService}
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
              date={state.date}
              minDate={today}
              maxDate={maxDate}
              onChangeDate={booking.setDate}
            />
            <JumpButton
              totalDurationMin={booking.totalDurationMin}
              loading={state.jumping}
              onJump={() => void jump()}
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
                date={state.date}
                selection={booking.selection}
                selectionDurationMin={booking.effectiveDurationMin}
                onSelectRow={booking.selectRow}
              />
            )}
            <Legend />
          </Card>

          {quote.quote && !quote.quote.isFree && (
            <>
              <DepositCard
                quote={quote.quote}
                onChange={quote.setDeposit}
                disabled={booking.flags.creatingHold}
              />
              {/* Below the priced breakdown, not above it: the client should
                  see what the booking costs before deciding how to pay for
                  it. Renders nothing when the balance is zero. */}
              <WalletPayOption
                balanceRial={balanceRial}
                payableNowRial={quote.quote.payableNowRial}
                checked={useWalletCredit}
                onChange={setUseWalletCredit}
                disabled={booking.flags.creatingHold}
              />
            </>
          )}

          <ReserveBar
            selectedServiceCount={booking.selectedServices.length}
            totalDurationMin={booking.totalDurationMin}
            totalPriceRial={booking.totalPriceRial}
            quote={quote.quote}
            selectedTime={booking.selectedStartTime}
            onReserve={hold.requestHold}
            loading={booking.flags.creatingHold}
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

        {/* Below the gallery, and rendering nothing when there are no
            reviews — supporting content must never push the calendar down. */}
        {provider.data && (
          <ReviewList
            username={username}
            ratingAverage={provider.data.ratingAverage}
            ratingCount={provider.data.ratingCount}
            delay={0.22}
            className="min-[960px]:[grid-area:gallery]"
          />
        )}
      </div>

      {/* Both are dismissible overlays, so a null fallback is correct — there
          is nothing on screen for a spinner to sit in front of, and the chunk
          lands in the same frame as the tap on any warm connection. */}
      <Suspense fallback={null}>
        {booking.flags.otpOpen && (
          <OtpSheet
            open
            onClose={booking.dismissAuth}
            onSuccess={() => {
              booking.dismissAuth();
              void hold.create();
            }}
          />
        )}
        {state.hold !== null && (
          <HoldSheet
            open
            hold={state.hold}
            confirming={booking.flags.confirmingHold}
            cancelling={booking.flags.cancellingHold}
            onConfirm={() => void hold.confirm()}
            onCancel={() => void hold.release()}
            onExpire={hold.expire}
          />
        )}
      </Suspense>

      {toast && <Toast message={toast.message} tone={toast.tone} />}
    </main>
  );
}
