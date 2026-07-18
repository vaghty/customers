import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from '@/components/ErrorState';
import { strings } from '@/lib/strings';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level boundary: an uncaught render error anywhere below shows a
 * full-screen recovery surface with a reload prompt instead of a blank
 * page. Recovery is a hard reload (the simplest reliable reset for an
 * SPA) — there is no partial retry path.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Surfaced for local debugging; no remote error reporting in the MVP.
    console.error('Unhandled render error:', error, info.componentStack);
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
          <ErrorState
            title={strings.common.appErrorTitle}
            description={strings.common.appErrorDescription}
            onRetry={() => window.location.reload()}
            retryLabel={strings.common.reload}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
