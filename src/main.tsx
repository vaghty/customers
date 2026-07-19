import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/theme.css';
import { App } from '@/app/App';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SessionProvider } from '@/auth/session';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <SessionProvider>
        <App />
      </SessionProvider>
    </ErrorBoundary>
  </StrictMode>,
);

// Deferred to idle, and behind a dynamic import, so neither the registration
// nor the module itself competes with the first render. Nothing in the app
// depends on the worker existing — it is an enhancement, so a failure here is
// silent by design.
const registerWhenIdle = () => {
  void import('@/pwa/registerPwa').then((module) => module.registerPwa());
};
// Checked by typeof rather than `in window`: the DOM lib declares
// requestIdleCallback unconditionally, so an `in` check narrows the else branch
// to `never` and the fallback stops type-checking.
if (typeof requestIdleCallback === 'function') {
  requestIdleCallback(registerWhenIdle, { timeout: 4000 });
} else {
  // Safari <17 has no requestIdleCallback, and it is the platform that most
  // needs the worker (iOS installability).
  window.setTimeout(registerWhenIdle, 2000);
}
