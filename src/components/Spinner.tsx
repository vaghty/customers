interface SpinnerProps {
  /** Diameter in rem. */
  size?: number;
  className?: string;
  /** Accessible label; omit inside an element that already has one. */
  label?: string;
}

/** Small accent ring spinner. */
export function Spinner({ size = 1.5, className, label }: SpinnerProps) {
  return (
    <span
      className={['vg-spinner inline-block', className ?? '']
        .filter(Boolean)
        .join(' ')}
      style={{ width: `${size}rem`, height: `${size}rem` }}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    />
  );
}
