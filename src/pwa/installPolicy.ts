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

import { canPromptInstall, type Platform } from '@/pwa/platform';

export interface InstallContext {
  /** Current route path. */
  path: string;
  /** How many separate visits this browser has made, including the current one. */
  sessionCount: number;
  /** Epoch ms of the last dismissal, or null. */
  dismissedAt: number | null;
  /** Already running as an installed app. */
  standalone: boolean;
  /** Which install path this browser supports. */
  platform: Platform;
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
  // Mobile, and only where installing works without switching browsers first.
  // An in-app browser still gets full instructions, but only if the user opens
  // the guide themselves — see the note in platform.ts.
  if (!canPromptInstall(context.platform)) return false;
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
