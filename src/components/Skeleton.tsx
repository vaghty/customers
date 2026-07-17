import type { CSSProperties } from 'react';

interface SkeletonProps {
  /** Sizing utilities — callers pass exact final dimensions to avoid CLS. */
  className?: string;
  style?: CSSProperties;
  /** Render as a circle (avatars). */
  circle?: boolean;
}

/** Shimmering placeholder block. Reserve the final element's dimensions. */
export function Skeleton({ className, style, circle = false }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={[
        'vg-skeleton block',
        circle ? 'rounded-full' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
    />
  );
}
