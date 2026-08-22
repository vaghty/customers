import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronEndIcon,
  ChevronStartIcon,
  CloseIcon,
} from '@/components/icons';
import { faDigits } from '@/domain/money';
import { strings } from '@/lib/strings';

export interface LightboxImage {
  id: string;
  src: string;
  alt: string;
}

interface LightboxProps {
  images: LightboxImage[];
  startIndex: number;
  onClose: () => void;
}

/** Below this horizontal travel a touch is a tap/scroll, not a swipe. */
const SWIPE_THRESHOLD_PX = 48;

const CONTROL =
  'flex h-11 w-11 flex-none items-center justify-center rounded-full bg-black/45 text-white transition-colors duration-150 ease-(--ease) hover:bg-black/65 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 disabled:opacity-30';

/**
 * Full-screen portfolio viewer. Lazy-loaded by its callers so none of this
 * lands on the provider route's initial chunk.
 *
 * RTL: the gallery reads right-to-left, so "next" sits to the *left*. The
 * arrow keys and swipe directions are mapped to that visual order, not to
 * raw index arithmetic.
 */
export default function Lightbox({
  images,
  startIndex,
  onClose,
}: LightboxProps) {
  const [index, setIndex] = useState(startIndex);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const total = images.length;
  const current = images[index];

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setIndex((i) => (i - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const { body } = document;
    const prevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';

    const raf = requestAnimationFrame(() => closeRef.current?.focus());

    function handleKeyDown(event: KeyboardEvent) {
      switch (event.key) {
        case 'Escape':
          event.stopPropagation();
          onClose();
          break;
        // RTL: left advances, right goes back.
        case 'ArrowLeft':
          event.preventDefault();
          goNext();
          break;
        case 'ArrowRight':
          event.preventDefault();
          goPrev();
          break;
        case 'Tab': {
          // Keep focus inside the overlay.
          const panel = panelRef.current;
          if (!panel) return;
          const items = panel.querySelectorAll<HTMLElement>('button');
          if (items.length === 0) return;
          const first = items[0]!;
          const last = items[items.length - 1]!;
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
          break;
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', handleKeyDown, true);
      body.style.overflow = prevOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, [goNext, goPrev, onClose]);

  function handleTouchStart(event: React.TouchEvent) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: React.TouchEvent) {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start === null || total < 2) return;

    const delta = (event.changedTouches[0]?.clientX ?? start) - start;
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
    // Dragging leftward pulls the next (left-hand) image into view.
    if (delta < 0) goNext();
    else goPrev();
  }

  if (!current) return null;

  return createPortal(
    <div
      ref={panelRef}
      className="fixed inset-0 z-50 flex flex-col bg-black/92"
      role="dialog"
      aria-modal="true"
      aria-label={strings.provider.lightboxLabel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex items-center justify-between gap-3 p-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <button
          ref={closeRef}
          type="button"
          className={CONTROL}
          onClick={onClose}
          aria-label={strings.provider.lightboxClose}
        >
          <CloseIcon className="h-5 w-5" />
        </button>
        {total > 1 && (
          <span className="text-[0.8rem] font-semibold text-white/80 [font-variant-numeric:tabular-nums]">
            {strings.provider.lightboxCounter(
              faDigits(index + 1),
              faDigits(total),
            )}
          </span>
        )}
      </div>

      {/* Backdrop click closes; the image itself must not. */}
      <div
        className="flex min-h-0 flex-1 items-center justify-center p-3"
        onClick={onClose}
      >
        <img
          src={current.src}
          alt={current.alt}
          className="max-h-full max-w-full object-contain"
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {total > 1 && (
        <div className="flex items-center justify-center gap-6 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            className={CONTROL}
            onClick={goPrev}
            aria-label={strings.provider.lightboxPrev}
          >
            <ChevronStartIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            className={CONTROL}
            onClick={goNext}
            aria-label={strings.provider.lightboxNext}
          >
            <ChevronEndIcon className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
