import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from '@/components/ErrorState';
import { strings } from '@/lib/strings';

interface ErrorBoundaryProps {
  children: ReactNode;
  /**
   * Changing this resets the boundary. Route-level boundaries pass the current
   * path, so navigating away from a screen that threw clears the error instead
   * of stranding the user on it — without this, a boundary that catches once
   * shows its fallback for the rest of the session, and the only way out of a
   * broken page is a reload.
   */
  resetKey?: string;
  /**
   * Render the fallback inline rather than filling the viewport. Route
   * boundaries use this: the header, footer and bottom nav are outside the
   * boundary and are still working, so covering them with a full-screen panel
   * would remove the navigation the user needs to leave the broken page.
   */
  inline?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  resetKey?: string;
}

/**
 * Catches an uncaught render error and shows a recovery surface instead of a
 * blank page.
 *
 * Used at two levels, deliberately:
 *
 *   - once around the whole tree in `main.tsx`, as the last line of defence.
 *     A failure there really is fatal, so recovery is a hard reload.
 *   - once per route inside `App`, keyed on the path. A render error in the
 *     wallet panel used to blank the entire application; now it takes out one
 *     route while the shell keeps working and the user can navigate away.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasError: true };
  }

  /**
   * Clears the error when the reset key changes.
   *
   * In `getDerivedStateFromProps` rather than an effect because a class
   * boundary has no effects, and because the reset must be visible in the
   * SAME render as the new key — deferring it to `componentDidUpdate` would
   * paint the fallback once more on the route the user just navigated to.
   */
  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ): Partial<ErrorBoundaryState> | null {
    if (props.resetKey !== state.resetKey) {
      return { hasError: false, resetKey: props.resetKey };
    }
    return null;
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Surfaced for local debugging; no remote error reporting in the MVP.
    console.error('Unhandled render error:', error, info.componentStack);
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          className={
            this.props.inline
              ? 'flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]'
              : 'flex min-h-screen items-center justify-center p-[clamp(1rem,4vw,2.5rem)]'
          }
        >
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
