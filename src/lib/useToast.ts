import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastTone = 'default' | 'error';

export interface ToastState {
  message: string;
  tone: ToastTone;
}

const TOAST_DURATION_MS = 3500;

/**
 * A single transient message, self-dismissing.
 *
 * Extracted from ProviderPage, where the timeout ref and its cleanup were
 * interleaved with the booking logic. It is generic — nothing here knows about
 * reservations — so it lives in `lib/` and the next screen that needs a toast
 * does not re-derive the timer handling.
 *
 * `show` is referentially stable, which matters more than it looks: it lands in
 * the dependency array of most of the booking effects, and an unstable one
 * would re-run all of them on every render.
 */
export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((message: string, tone: ToastTone = 'default') => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setToast({ message, tone });
    timeoutRef.current = setTimeout(() => setToast(null), TOAST_DURATION_MS);
  }, []);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    [],
  );

  return { toast, show };
}
