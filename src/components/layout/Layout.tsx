import { Suspense, lazy, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { Header } from '@/components/layout/Header';
import { chromeForPath } from '@/components/layout/chrome';
import { strings } from '@/lib/strings';

// Neither renders on the provider page — the route with the tightest JS
// budget — so keeping them out of the main chunk is free headroom there.
// `null` fallbacks: both are page furniture, not content worth a spinner.
const Footer = lazy(() => import('@/components/layout/Footer'));
const BottomNav = lazy(() => import('@/components/layout/BottomNav'));

// Purely decorative and behind all content, so deferring it is invisible —
// and it keeps the themed glyph set off the provider route's critical path.
const AmbientBackdrop = lazy(() => import('@/components/AmbientBackdrop'));

// Offline bar + update/install prompts. Lazy for the same reason: none of it
// renders on a first visit, and the provider route has ~5 KB gzip of headroom.
const PwaSurfaces = lazy(() => import('@/pwa/PwaSurfaces'));

interface LayoutProps {
  children: ReactNode;
}

/**
 * The app shell. Owns the single Header/Footer/BottomNav instance and picks
 * each route's chrome via `chromeForPath`, so pages stay pure content and
 * navigation can never drift between them.
 */
export function Layout({ children }: LayoutProps) {
  const [path] = useLocation();
  const chrome = chromeForPath(path);

  return (
    <div className="flex min-h-screen flex-col">
      {/* First focusable thing in the document, so Tab from a cold load
          offers it before the header's back / share / theme controls. It
          targets the content wrapper below rather than a page's own <main>:
          every route renders its own, and a skip link whose target only
          exists on some pages is worse than none. */}
      <a href="#main" className="vg-skip-link">
        {strings.nav.skipToContent}
      </a>

      {/* Rendered unconditionally and unkeyed: it must survive route changes
          so the glyph field keeps drifting instead of restarting on every
          navigation. */}
      <Suspense fallback={null}>
        <AmbientBackdrop />
      </Suspense>

      {/* Before the header so the offline bar pushes it down rather than
          covering it — a warning that hides the back button is worse than none. */}
      <Suspense fallback={null}>
        <PwaSurfaces />
      </Suspense>

      <Header variant={chrome.header} share={chrome.share} />

      {/* Pad past the fixed bottom nav on mobile so nothing hides under it.
          `tabIndex={-1}` is what makes the skip link actually move focus:
          without it the browser scrolls to the target and leaves focus on
          <body>, so the next Tab returns to the top of the header — the
          exact trip the link exists to skip. */}
      <div
        id="main"
        tabIndex={-1}
        className={[
          'flex flex-1 flex-col outline-none',
          chrome.bottomNav
            ? 'pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0'
            : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>

      {chrome.footer && (
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      )}
      {chrome.bottomNav && (
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
      )}
    </div>
  );
}
