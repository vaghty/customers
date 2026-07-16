import { lazy, Suspense } from 'react';
import { Route, Switch } from 'wouter';
import { Spinner } from '@/components/Spinner';
import { NotFound } from '@/app/NotFound';
import ProviderPage from '@/features/provider-profile/ProviderPage';

const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const Gallery = lazy(() => import('@/dev/Gallery').then((m) => ({ default: m.Gallery })));

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner label="در حال بارگذاری…" />
    </div>
  );
}

export function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route path="/dev/gallery" component={Gallery} />
        <Route path="/:username" component={ProviderPage} />
        <Route path="*" component={NotFound} />
      </Switch>
    </Suspense>
  );
}
