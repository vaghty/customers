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
      // The browser already swallows clicks on a label whose input is
      // disabled; the cursor has to be told separately, or the row still
      // invites a tap that does nothing.
      className={[
        'flex items-center gap-[0.7rem]',
        rest.disabled ? 'cursor-not-allowed' : 'cursor-pointer',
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
