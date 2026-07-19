import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { strings } from '@/lib/strings';
import { useConnectivity } from '@/lib/useConnectivity';
import { applyUpdate, onUpdateAvailable } from '@/pwa/registerPwa';
import { InstallGuide } from '@/pwa/InstallGuide';
import { onOpenInstallGuide } from '@/pwa/guideBus';
import { shouldOfferInstall } from '@/pwa/installPolicy';
import { detectPlatform, isStandalone, type Platform } from '@/pwa/platform';
import {
  isUpdateDismissible,
  isUpdateSuppressedOn,
  markOffered,
  recordDismissal,
} from '@/pwa/updatePolicy';
import {
  countSession,
  readHasBooked,
  readInstallDismissedAt,
  readNagState,
  writeInstallDismissedAt,
  writeNagState,
} from '@/pwa/storage';

/**
 * Every PWA-owned piece of chrome, in one lazily-loaded module.
 *
 * Bundled together on purpose: the provider route has the tightest JS budget in
 * the app, and three separate lazy chunks would cost three `import()` references
 * in the main chunk to save nothing — none of this ever renders without the
 * others being at least evaluated.
 */

/**
 * A thin in-flow bar rather than a toast or an overlay. On the booking page this
 * is load-bearing information, not a notification: it is the difference between
 * a user understanding the times on screen may be stale and one booking blind
 * against a timetable that stopped updating minutes ago. It must not be
 * dismissible and must not time out.
 */
function OfflineBar() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-reserved-bg text-reserved px-4 py-1.5 text-center text-[0.78rem]"
    >
      {strings.pwa.offline}
    </div>
  );
}

function UpdatePrompt() {
  const [path] = useLocation();
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [dismissible, setDismissible] = useState(true);

  useEffect(
    () =>
      onUpdateAvailable(() => {
        const now = Date.now();
        // Stamp the first offer even if the banner is suppressed on this route,
        // so the 7-day deferral clock starts when the update actually shipped.
        const state = markOffered(readNagState(), now);
        writeNagState(state);
        setDismissible(isUpdateDismissible(state, now));
        setAvailable(true);
      }),
    [],
  );

  const dismiss = useCallback(() => {
    const next = recordDismissal(readNagState(), Date.now());
    writeNagState(next);
    setDismissed(true);
  }, []);

  if (!available || isUpdateSuppressedOn(path)) return null;
  if (dismissed && dismissible) return null;

  return (
    <div className="vg-card mx-auto flex max-w-[min(92vw,26rem)] flex-col gap-2 p-4">
      <p className="text-text text-[0.9rem] font-bold">
        {strings.pwa.updateTitle}
      </p>
      <p className="text-text-soft text-[0.8rem]">{strings.pwa.updateBody}</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={applyUpdate}>
          {strings.pwa.updateAction}
        </Button>
        {dismissible && (
          <Button size="sm" variant="ghost" onClick={dismiss}>
            {strings.pwa.updateDismiss}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Owns both the install banner and the guide sheet.
 *
 * Always mounted, even when `bannerAllowed` is false, because it also hosts the
 * guide-bus listener — the footer's «راهنمای نصب» link has to work regardless of
 * whether an update banner happens to be occupying the prompt slot.
 */
function InstallPrompt({ bannerAllowed }: { bannerAllowed: boolean }) {
  const [path] = useLocation();
  // Derived at init rather than from an effect: all three inputs are readable
  // synchronously, so an effect would render once with wrong values and then
  // correct itself — a flash of the banner in cases that should never show it.
  // `countSession` is idempotent within a session, so StrictMode's double
  // invocation of these initialisers does not inflate the visit count.
  const [platform] = useState<Platform>(() =>
    detectPlatform(navigator.userAgent),
  );
  const [standalone, setStandalone] = useState(isStandalone);
  const [offer, setOffer] = useState(() =>
    shouldOfferInstall(
      {
        path: window.location.pathname,
        sessionCount: countSession(),
        dismissedAt: readInstallDismissedAt(),
        standalone: isStandalone(),
        platform: detectPlatform(navigator.userAgent),
        hasBooked: readHasBooked(),
      },
      Date.now(),
    ),
  );
  const [dismissed, setDismissed] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  // Chrome's beforeinstallprompt. Typed locally rather than pulled from a lib —
  // it is not in the DOM lib and this is the only place it is used.
  const [deferred, setDeferred] = useState<
    (Event & { prompt: () => Promise<void> }) | null
  >(null);

  useEffect(() => {
    function handleBeforeInstall(event: Event) {
      // Suppress Chrome's own mini-infobar so the ask happens on our terms,
      // per the trigger policy in installPolicy.ts.
      event.preventDefault();
      setDeferred(event as Event & { prompt: () => Promise<void> });
    }

    function handleInstalled() {
      setOffer(false);
      setStandalone(true);
      // Far-future stamp: installed is permanent as far as this prompt cares.
      writeInstallDismissedAt(Number.MAX_SAFE_INTEGER);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    // Opened deliberately from the footer. That path ignores the trigger policy
    // entirely — someone who went looking for the guide gets it wherever they
    // are, including in an in-app browser where the answer is "open in Safari".
    const unsubscribe = onOpenInstallGuide(() => setGuideOpen(true));

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
      unsubscribe();
    };
  }, []);

  const dismiss = useCallback(() => {
    writeInstallDismissedAt(Date.now());
    setDismissed(true);
  }, []);

  const nativeInstall = useCallback(() => {
    void deferred?.prompt();
    setGuideOpen(false);
    setDismissed(true);
  }, [deferred]);

  // Re-checked against the live path: the policy runs on mount, but wouter
  // navigation must be able to take the banner away without a remount.
  const onAllowedPath = path === '/' || path === '/profile';
  const showBanner = bannerAllowed && offer && !dismissed && onAllowedPath;

  return (
    <>
      {showBanner && (
        <div className="vg-card mx-auto flex max-w-[min(92vw,26rem)] flex-col gap-2 p-4">
          <p className="text-text text-[0.9rem] font-bold">
            {strings.pwa.installTitle}
          </p>
          <p className="text-text-soft text-[0.8rem]">
            {strings.pwa.installBody}
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setGuideOpen(true)}>
              {strings.pwa.installAction}
            </Button>
            <Button size="sm" variant="ghost" onClick={dismiss}>
              {strings.pwa.installDismiss}
            </Button>
          </div>
        </div>
      )}

      <InstallGuide
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        platform={platform}
        standalone={standalone}
        onNativeInstall={deferred ? nativeInstall : undefined}
      />
    </>
  );
}

/**
 * The offline bar sits in normal flow so it pushes the header down instead of
 * covering it. The prompts are fixed above the bottom nav, and only one shows at
 * a time — an update the user has not applied always outranks an install offer.
 */
export default function PwaSurfaces() {
  const connectivity = useConnectivity();
  const [updatePending, setUpdatePending] = useState(false);

  useEffect(() => onUpdateAvailable(() => setUpdatePending(true)), []);

  return (
    <>
      {connectivity === 'offline' && <OfflineBar />}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-[calc(1rem+env(safe-area-inset-bottom))] [&>*]:pointer-events-auto">
        {updatePending && <UpdatePrompt />}
        {/* Always mounted — it hosts the guide sheet and the guide-bus listener,
            which the footer link needs whether or not a banner is showing. Only
            the banner itself yields to a pending update. */}
        <InstallPrompt bannerAllowed={!updatePending} />
      </div>
    </>
  );
}
