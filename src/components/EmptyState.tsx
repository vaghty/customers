import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  /** Optional inline SVG glyph. */
  icon?: ReactNode;
  /** Optional call-to-action (e.g. a Button). */
  action?: ReactNode;
}

/**
 * Neutral empty surface (no reservations yet, etc.). Copy supplied by the
 * caller so the primitive holds no literal text.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="vg-card flex flex-col items-center gap-3 text-center">
      {icon}
      <p className="text-[0.98rem] font-bold text-text">{title}</p>
      {description && (
        <p className="text-[0.85rem] text-text-soft">{description}</p>
      )}
      {action}
    </div>
  );
}
