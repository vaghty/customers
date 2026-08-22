// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { strings } from '@/lib/strings';

function Boom(): never {
  throw new Error('render exploded');
}

beforeEach(() => {
  // React logs the caught error itself; silence it so the run stays readable.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ErrorBoundary', () => {
  it('shows the recovery surface instead of propagating', () => {
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert').textContent).toContain(
      strings.common.appErrorTitle,
    );
  });

  it('clears the error when the reset key changes', () => {
    // This is the whole reason route boundaries are keyed on the path: without
    // it, one throw pins the fallback for the rest of the session and the only
    // escape is a reload.
    const { rerender } = render(
      <ErrorBoundary resetKey="/wallet">
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.queryByRole('alert')).not.toBeNull();

    rerender(
      <ErrorBoundary resetKey="/profile">
        <p>سالم</p>
      </ErrorBoundary>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('سالم')).toBeTruthy();
  });

  it('keeps showing the error while the reset key is unchanged', () => {
    const { rerender } = render(
      <ErrorBoundary resetKey="/wallet">
        <Boom />
      </ErrorBoundary>,
    );
    rerender(
      <ErrorBoundary resetKey="/wallet">
        <p>سالم</p>
      </ErrorBoundary>,
    );
    expect(screen.queryByRole('alert')).not.toBeNull();
  });

  it('renders children untouched when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>محتوا</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('محتوا')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
