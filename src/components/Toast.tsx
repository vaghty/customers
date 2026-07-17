type ToastTone = 'default' | 'error';

interface ToastProps {
  message: string;
  tone?: ToastTone;
}

/**
 * Single, bottom-anchored toast (sits above the sticky reserve bar via the
 * safe-area inset). Presentational only — a host owns show/hide timing.
 * `aria-live="polite"` announces the message without stealing focus.
 */
export function Toast({ message, tone = 'default' }: ToastProps) {
  return (
    <div
      className="fixed inset-x-0 z-30 flex justify-center px-4 pointer-events-none"
      style={{ bottom: 'calc(6rem + env(safe-area-inset-bottom))' }}
    >
      <div
        role="status"
        aria-live="polite"
        className={[
          'vg-toast pointer-events-auto max-w-[min(92vw,26rem)] px-[1.1rem] py-[0.75rem] text-[0.85rem] text-center',
          tone === 'error' ? 'text-reserved' : 'text-text',
        ].join(' ')}
      >
        {message}
      </div>
    </div>
  );
}
