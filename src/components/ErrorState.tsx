import type { ReactNode } from 'react';
import { Button } from './Button';

interface ErrorStateProps {
  title: string;
  description?: string;
  /** Retry affordance — pass both to render the button. */
  onRetry?: () => void;
  retryLabel?: string;
  /** Optional inline SVG glyph. */
  icon?: ReactNode;
}

/**
 * Full-panel error surface. Copy is supplied by the caller (from
 * `lib/strings`) so this primitive stays free of literal text.
 */
export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  icon,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="vg-card flex flex-col items-center gap-3 text-center"
    >
      {icon}
      <p className="text-[0.98rem] font-bold text-text">{title}</p>
      {description && (
        <p className="text-[0.85rem] text-text-soft">{description}</p>
      )}
      {onRetry && retryLabel && (
        <Button variant="ghost" onClick={onRetry} className="mt-1">
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
