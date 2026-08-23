import { lazy, Suspense } from 'react';
import { Route, Switch, useLocation } from 'wouter';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { BrandLoader } from '@/components/BrandLoader';
import { Layout } from '@/components/layout/Layout';
import { NotFound } from '@/app/NotFound';

// `/` is the discovery feed, not a marketing page — see HomePage's own
// comment for why the landing page that used to live here was deleted rather
// than moved. Lazy like every other route: it is the most common entry point,
// but arriving cold means the chunk downloads in parallel with the API calls
// the page blocks on anyway.
const HomePage = lazy(() => import('@/features/home/HomePage'));
// Lazy like every other route. It was eager on the theory that the provider
// page is the app's most common entry point and should not wait on a second
// round-trip — but "most common entry point" means arriving cold from a
// pasted link, where the chunk is fetched in parallel with the API calls the
// page blocks on anyway. Eagerness bought nothing there and cost every OTHER
// route the whole provider-page subtree in the main chunk.
const ProviderPage = lazy(
  () => import('@/features/provider-profile/ProviderPage'),
);
const ReservationDetailPage = lazy(
  () => import('@/features/account/ReservationDetailPage'),
);
// Reached from a link the provider sends by SMS, so it is routinely the very
// first page of a session — but never on a first visit, so it stays lazy.
const SettlementPage = lazy(
  () => import('@/features/settlement/SettlementPage'),
);
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
// Prose routes. Each is its own chunk rather than one shared "static" bundle:
// somebody opening /terms is not about to read /help, and the three together
// are mostly Persian body copy.
const HelpPage = lazy(() => import('@/features/static/HelpPage'));
const TermsPage = lazy(() => import('@/features/static/TermsPage'));
const PrivacyPage = lazy(() => import('@/features/static/PrivacyPage'));
const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const ProfilePage = lazy(() => import('@/features/account/ProfilePage'));
const PaymentSuccessPage = lazy(
  () => import('@/features/booking/PaymentSuccessPage'),
);
const PaymentFailurePage = lazy(
  () => import('@/features/booking/PaymentFailurePage'),
);
// Where the gateway returns the payer. Lazy like its siblings — nobody
// reaches it without first completing a checkout.
const PaymentCallbackPage = lazy(
  () => import('@/features/booking/PaymentCallbackPage'),
);
// Dev-only primitives gallery. Guarding the import in a statically-false
// branch lets Rollup drop the chunk entirely from production builds.
const Gallery = import.meta.env.DEV
  ? lazy(() => import('@/dev/Gallery').then((m) => ({ default: m.Gallery })))
  : null;

/**
 * Shown while a route chunk downloads. The branded mark rather than a generic
 * ring: this is the same wait the first-load splash covers, and swapping one
 * loader for another between the two would read as two different products
 * handing off to each other.
 */
function RouteFallback() {
  return (
    <div className="flex flex-1 items-center justify-center py-20">
      <BrandLoader size={56} label="در حال بارگذاری…" />
    </div>
  );
}

export function App() {
  const [path] = useLocation();

  return (
    <Layout>
      {/* Keyed on the path, so navigating away from a route that threw clears
          the error. Inside Layout rather than around it: the header, footer and
          bottom nav must survive a route-level failure — they are how the user
          leaves the broken page. */}
      <ErrorBoundary resetKey={path} inline>
        <Suspense fallback={<RouteFallback />}>
          <Switch>
            <Route path="/" component={HomePage} />
            <Route path="/login" component={LoginPage} />
            <Route path="/profile" component={ProfilePage} />
          <Route path="/reservations/:id" component={ReservationDetailPage} />
          <Route path="/settle/:id" component={SettlementPage} />
          <Route path="/settings" component={SettingsPage} />
          <Route path="/help" component={HelpPage} />
          <Route path="/terms" component={TermsPage} />
          <Route path="/privacy" component={PrivacyPage} />
            <Route path="/payment/callback" component={PaymentCallbackPage} />
            <Route path="/payment/success" component={PaymentSuccessPage} />
            <Route path="/payment/failure" component={PaymentFailurePage} />
            {import.meta.env.DEV && Gallery && (
              <Route path="/dev/gallery" component={Gallery} />
            )}
            <Route path="/:username" component={ProviderPage} />
            <Route path="*" component={NotFound} />
          </Switch>
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}
