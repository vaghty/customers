/**
 * Whether to offer "add to home screen", and on which platform path.
 *
 * An install prompt is interruptive by nature, so the bar for showing one is
 * high: this app's core surface is a stranger's booking page reached from a
 * shared link, and someone mid-booking does not want a banner about installing.
 * The rules below exist to make sure the ask lands only where it is plausibly
 * welcome — a return visitor on their own pages.
 *
 * Pure and side-effect free so `installPolicy.test.ts` can pin the rules down.
 */

export type InstallPlatform = 'android' | 'ios' | 'none';

export interface InstallContext {
  /** Current route path. */
  path: string;
  /** How many separate visits this browser has made, including the current one. */
  sessionCount: number;
  /** Epoch ms of the last dismissal, or null. */
  dismissedAt: number | null;
  /** Already running as an installed app. */
  standalone: boolean;
  /** Whether an install is technically possible here. */
  platform: InstallPlatform;
  /** The user has completed at least one booking on this device. */
  hasBooked: boolean;
}

/** Long enough that a declined prompt does not feel like nagging. */
export const DISMISS_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * The only two routes where an install prompt may appear.
 *
 * Deliberately an allowlist, not a denylist. `/{username}` is a catch-all route,
 * so any denylist would have to enumerate everything else correctly forever —
 * and the cost of getting that wrong is a banner on top of the booking funnel.
 */
const ALLOWED_PATHS = new Set(['/', '/profile']);

export function shouldOfferInstall(
  context: InstallContext,
  now: number,
): boolean {
  if (context.standalone) return false;
  if (context.platform === 'none') return false;
  if (!ALLOWED_PATHS.has(context.path)) return false;

  if (
    context.dismissedAt !== null &&
    now - context.dismissedAt < DISMISS_COOLDOWN_MS
  ) {
    return false;
  }

  // Never on a first visit. Someone who has booked has demonstrated the app is
  // useful to them, which is the earliest point the ask makes sense.
  return context.hasBooked || context.sessionCount >= 2;
}

/**
 * Which install affordance, if any, this browser supports.
 *
 * `promptAvailable` reflects whether a `beforeinstallprompt` event was captured.
 * iOS never fires it and offers no API at all, so it gets manual instructions —
 * detected by UA because there is genuinely nothing else to test for. In-app
 * browsers (Instagram, Telegram) are excluded: they cannot add to the home
 * screen, so instructions there would be a dead end.
 */
export function detectPlatform(
  userAgent: string,
  promptAvailable: boolean,
): InstallPlatform {
  if (promptAvailable) return 'android';

  const isIos = /iphone|ipad|ipod/i.test(userAgent);
  if (!isIos) return 'none';

  const isInAppBrowser = /fban|fbav|instagram|telegram|line\/|micromessenger/i.test(
    userAgent,
  );
  if (isInAppBrowser) return 'none';

  // Safari only: other iOS browsers render in WKWebView and have no A2HS entry.
  const isSafari = /safari/i.test(userAgent) && !/crios|fxios|edgios/i.test(userAgent);
  return isSafari ? 'ios' : 'none';
}
