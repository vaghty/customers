/**
 * Paths the service worker must NOT answer with the cached app shell.
 *
 * This list lives in `src/` rather than inline in `vite.config.ts` for one
 * reason: it is the single most dangerous piece of PWA configuration in the app,
 * and here it can be unit-tested (`denylist.test.ts`). An entry that is too broad
 * silently breaks the two routes the business depends on — `/{username}`, which
 * is a catch-all and therefore matches almost any prefix you might add, and
 * `/payment/*`, which the gateway redirects into from outside the app.
 *
 * The rule: this list contains real files that nginx serves directly, and
 * nothing else. It is never a place to exclude application routes.
 */
export const NAVIGATE_FALLBACK_DENYLIST: RegExp[] = [
  /^\/assets\//,
  /^\/fonts\//,
  /^\/icons\//,
  /^\/sw\.js$/,
  /^\/workbox-[^/]+\.js$/,
  /^\/manifest\.webmanifest$/,
  /^\/favicon\.(?:svg|ico)$/,
  /^\/favicon-\d+\.png$/,
  /^\/\.well-known\//,
];

/** Exported for the test; mirrors how Workbox evaluates the denylist. */
export function isDenied(pathname: string): boolean {
  return NAVIGATE_FALLBACK_DENYLIST.some((pattern) => pattern.test(pathname));
}
