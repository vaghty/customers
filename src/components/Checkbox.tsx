import type { InputHTMLAttributes, ReactNode } from 'react';

interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'children'
> {
  /** Row content rendered next to the box (name, duration, price…). */
  children?: ReactNode;
}

/**
 * Accessible checkbox primitive — a visually-hidden native `<input>` drives
 * a styled box with a scaling ✓ (port of `.svc-native` / `.svc-check`).
 * Wrapped in a `<label>` so the whole row is clickable and screen-reader
 * associated without an explicit id.
 */
export function Checkbox({ children, className, ...rest }: CheckboxProps) {
  return (
    <label
      className={[
        'flex items-center gap-[0.7rem] cursor-pointer',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <input type="checkbox" className="vg-checkbox-native" {...rest} />
      <span className="vg-checkbox-box" aria-hidden="true" />
      {children}
    </label>
  );
}
