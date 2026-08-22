import { useEffect } from 'react';
import { setHead, type HeadOptions } from '@/lib/head';
import { strings } from '@/lib/strings';

/** «وقتی» — appended to every page title so a tab is identifiable at a glance. */
export function pageTitle(prefix?: string): string {
  return prefix
    ? `${prefix} | ${strings.brand.wordmark}`
    : `${strings.brand.wordmark} — ${strings.brand.tagline}`;
}

/**
 * Applies a route's head tags on mount and whenever they change.
 *
 * Takes the already-composed object rather than a title string, so a page with
 * nothing to add (a payment leg, a 404) can still set a real title in one line
 * while the provider page passes the full set.
 *
 * `JSON.stringify` in the dependency array on purpose: every call site builds
 * this object inline, so an identity comparison would re-run the effect on
 * every render. The object is small and flat, and stringifying it is cheaper
 * than asking twelve call sites to remember `useMemo`.
 */
export function useHead(options: HeadOptions | null): void {
  const key = options ? JSON.stringify(options) : null;
  useEffect(() => {
    if (!key) return;
    setHead(JSON.parse(key) as HeadOptions);
  }, [key]);
}
