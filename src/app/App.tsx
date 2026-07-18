import { lazy, Suspense } from 'react';
import { Route, Switch } from 'wouter';
import { Spinner } from '@/components/Spinner';
import { Layout } from '@/components/layout/Layout';
import { NotFound } from '@/app/NotFound';
import ProviderPage from '@/features/provider-profile/ProviderPage';

const LandingPage = lazy(() => import('@/features/landing/LandingPage'));
const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const ProfilePage = lazy(() => import('@/features/account/ProfilePage'));
const PaymentSuccessPage = lazy(
  () => import('@/features/booking/PaymentSuccessPage'),
);
const PaymentFailurePage = lazy(
  () => import('@/features/booking/PaymentFailurePage'),
);
// Dev-only primitives gallery. Guarding the import in a statically-false
// branch lets Rollup drop the chunk entirely from production builds.
const Gallery = import.meta.env.DEV
  ? lazy(() => import('@/dev/Gallery').then((m) => ({ default: m.Gallery })))
  : null;

function RouteFallback() {
  return (
    <div className="flex flex-1 items-center justify-center py-20">
      <Spinner label="در حال بارگذاری…" />
    </div>
  );
}

export function App() {
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>
        <Switch>
          <Route path="/" component={LandingPage} />
          <Route path="/login" component={LoginPage} />
          <Route path="/profile" component={ProfilePage} />
          <Route path="/payment/success" component={PaymentSuccessPage} />
          <Route path="/payment/failure" component={PaymentFailurePage} />
          {import.meta.env.DEV && Gallery && (
            <Route path="/dev/gallery" component={Gallery} />
          )}
          <Route path="/:username" component={ProviderPage} />
          <Route path="*" component={NotFound} />
        </Switch>
      </Suspense>
    </Layout>
  );
}
