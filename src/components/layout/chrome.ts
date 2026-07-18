export type HeaderVariant = 'full' | 'minimal';

export interface Chrome {
  header: HeaderVariant;
  footer: boolean;
  bottomNav: boolean;
  /** Provider pages expose a share action — the link *is* the product. */
  share: boolean;
}

/** Marketing / account pages: the full site chrome. */
const SITE: Chrome = {
  header: 'full',
  footer: true,
  bottomNav: true,
  share: false,
};

/**
 * Task-focused pages (login, payment callbacks, 404): a minimal header and
 * nothing else, so nothing competes with the single action on the page.
 */
const FOCUSED: Chrome = {
  header: 'minimal',
  footer: false,
  bottomNav: false,
  share: false,
};

const STATIC_ROUTES: Record<string, Chrome> = {
  '/': SITE,
  '/profile': SITE,
  '/login': FOCUSED,
  '/payment/success': FOCUSED,
  '/payment/failure': FOCUSED,
};

/**
 * Resolves the chrome for a path. The provider page is the catch-all
 * `/:username` route, so anything that isn't a known static route and is
 * exactly one segment deep is treated as a provider page: minimal header
 * plus a share action, and **no bottom nav or footer** — the sticky
 * `ReserveBar` owns the bottom edge there and must not be competed with.
 */
export function chromeForPath(path: string): Chrome {
  const normalized = path.length > 1 ? path.replace(/\/+$/, '') : path;
  const preset = STATIC_ROUTES[normalized];
  if (preset) return preset;

  const segments = normalized.split('/').filter(Boolean);
  return segments.length === 1 ? { ...FOCUSED, share: true } : FOCUSED;
}
