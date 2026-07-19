import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { strings } from '@/lib/strings';
import { useConnectivity } from '@/lib/useConnectivity';
import { applyUpdate, onUpdateAvailable } from '@/pwa/registerPwa';
import {
  detectPlatform,
  shouldOfferInstall,
  type InstallPlatform,
} from '@/pwa/installPolicy';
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

function InstallPrompt() {
  const [path] = useLocation();
  const [platform, setPlatform] = useState<InstallPlatform>('none');
  const [dismissed, setDismissed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Chrome's beforeinstallprompt. Typed locally rather than pulled from a lib —
  // it is not in the DOM lib and this is the only place it is used.
  const [deferred, setDeferred] = useState<
    (Event & { prompt: () => Promise<void> }) | null
  >(null);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // iOS-only, and not in the DOM lib.
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    function evaluate(promptEvent: typeof deferred) {
      const detected = detectPlatform(navigator.userAgent, promptEvent !== null);
      const offer = shouldOfferInstall(
        {
          path: window.location.pathname,
          sessionCount: countSession(),
          dismissedAt: readInstallDismissedAt(),
          standalone,
          platform: detected,
          hasBooked: readHasBooked(),
        },
        Date.now(),
      );
      setPlatform(offer ? detected : 'none');
    }

    function handleBeforeInstall(event: Event) {
      // Suppress Chrome's own mini-infobar so the ask happens on our terms,
      // per the trigger policy in installPolicy.ts.
      event.preventDefault();
      const typed = event as Event & { prompt: () => Promise<void> };
      setDeferred(typed);
      evaluate(typed);
    }

    function handleInstalled() {
      setPlatform('none');
      // Far-future stamp: installed is permanent as far as this prompt cares.
      writeInstallDismissedAt(Number.MAX_SAFE_INTEGER);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    evaluate(null);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    writeInstallDismissedAt(Date.now());
    setDismissed(true);
  }, []);

  const install = useCallback(() => {
    if (platform === 'ios') {
      setSheetOpen(true);
      return;
    }
    void deferred?.prompt();
    setDismissed(true);
  }, [platform, deferred]);

  // Re-checked against the live path: the policy runs on mount, but wouter
  // navigation must be able to take the banner away without a remount.
  if (dismissed || platform === 'none') return null;
  if (path !== '/' && path !== '/profile') return null;

  return (
    <>
      <div className="vg-card mx-auto flex max-w-[min(92vw,26rem)] flex-col gap-2 p-4">
        <p className="text-text text-[0.9rem] font-bold">
          {strings.pwa.installTitle}
        </p>
        <p className="text-text-soft text-[0.8rem]">{strings.pwa.installBody}</p>
        <div className="flex gap-2">
          <Button size="sm" onClick={install}>
            {strings.pwa.installAction}
          </Button>
          <Button size="sm" variant="ghost" onClick={dismiss}>
            {strings.pwa.installDismiss}
          </Button>
        </div>
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={strings.pwa.iosSheetTitle}
      >
        <ol className="text-text-soft mt-3 flex list-inside list-decimal flex-col gap-2 text-[0.85rem]">
          <li>{strings.pwa.iosStep1}</li>
          <li>{strings.pwa.iosStep2}</li>
          <li>{strings.pwa.iosStep3}</li>
        </ol>
        <div className="mt-4">
          <Button block onClick={() => setSheetOpen(false)}>
            {strings.pwa.iosSheetClose}
          </Button>
        </div>
      </Sheet>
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
        {updatePending ? <UpdatePrompt /> : <InstallPrompt />}
      </div>
    </>
  );
}
