import { useCallback, useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Optional heading; also wired as the dialog's accessible name. */
  title?: string;
  /** Accessible name when no visible title is rendered. */
  ariaLabel?: string;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Mobile-first bottom sheet: glass panel pinned to the bottom with a
 * backdrop, safe-area padding, Escape / backdrop close, a focus trap, and
 * focus restoration on close. Rendered through a portal so it always sits
 * above page content regardless of stacking context.
 */
export function Sheet({
  open,
  onClose,
  title,
  ariaLabel,
  children,
}: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const panel = panelRef.current;
      if (!panel) return;
      const items = panel.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const { body } = document;
    const prevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown, true);

    // Move focus into the sheet on the next frame so the entrance animation
    // has mounted the panel.
    const raf = requestAnimationFrame(() => {
      const panel = panelRef.current;
      const firstField = panel?.querySelector<HTMLElement>(FOCUSABLE);
      (firstField ?? panel)?.focus();
    });

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', handleKeyDown, true);
      body.style.overflow = prevOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, [open, handleKeyDown]);

  if (!open) return null;

  return createPortal(
    <>
      <div className="vg-sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className="vg-sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-label={title ? undefined : ariaLabel}
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
      >
        <div className="vg-sheet-grip" aria-hidden="true" />
        {title && (
          <h2 id={titleId} className="vg-card__eyebrow">
            {title}
          </h2>
        )}
        {children}
      </div>
    </>,
    document.body,
  );
}

/* ------------------------------------------------------------------ *
 * COMPOSITION
 *
 * Five sheets — hold, OTP, cancel, dispute, confirm — had each written the
 * same three-part layout by hand: a stacked body, an alert paragraph, and a
 * primary/secondary action row. They had already drifted: two of them added a
 * manual <Spinner> beside a Button that was ALSO given `busy`, which renders
 * its own, so a cancellation showed two spinners at once.
 *
 * These are plain components over the existing utilities rather than new
 * `.vg-*` recipes, and that is a deliberate departure from the usual rule that
 * shared layout belongs in tools/ds. Tailwind emits each utility exactly once
 * no matter how many call sites use it, so moving `flex flex-col gap-3` into a
 * recipe would ADD a rule without removing the utility — and the CSS budget is
 * at 14.90 of 15.00 KB gzip. Recipes earn their place when they carry state or
 * material; these carry neither.
 * ------------------------------------------------------------------ */

/** The sheet's stacked content region. */
export function SheetBody({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3">{children}</div>;
}

/**
 * An action failure, announced.
 *
 * `role="alert"` so it is read when it appears rather than when the field is
 * next focused — a sheet's error usually concerns the button, not an input, so
 * there may be no next focus at all. Renders nothing when there is no message,
 * so callers do not each repeat the guard.
 */
export function SheetError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-[0.82rem] text-reserved">
      {children}
    </p>
  );
}

/**
 * The action row: confirm first in the reading direction, dismiss second.
 *
 * Order is fixed here rather than left to each sheet, because a dismiss button
 * that moves between screens is how someone cancels a booking they meant to
 * confirm.
 */
export function SheetActions({ children }: { children: ReactNode }) {
  return <div className="mt-2 flex gap-3">{children}</div>;
}

