import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Entrance stagger in seconds (mockup uses 0.02 / 0.08 / 0.14). */
  delay?: number;
  /** Disable the rise-in entrance animation. */
  noAnimation?: boolean;
  /** Drop the inner padding so media can run edge to edge (hero covers). */
  flush?: boolean;
  children: ReactNode;
}

/**
 * Glass surface primitive — the layered-gradient card recipe from the
 * mockup, with an optional staggered fade/rise entrance.
 */
export function Card({
  delay = 0,
  noAnimation = false,
  flush = false,
  className,
  style,
  children,
  ...rest
}: CardProps) {
  const cardStyle: CSSProperties | undefined =
    delay && !noAnimation ? { ...style, animationDelay: `${delay}s` } : style;

  return (
    <section
      className={[
        'vg-surface',
        flush ? '' : 'vg-card',
        noAnimation ? '' : 'vg-rise',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={cardStyle}
      {...rest}
    >
      {children}
    </section>
  );
}

interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  children: ReactNode;
}

/** Uppercase, letter-spaced, faint section heading (mockup `.card h2`). */
export function CardTitle({ className, children, ...rest }: CardTitleProps) {
  return (
    <h2
      className={['vg-card-title', className ?? ''].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </h2>
  );
}
