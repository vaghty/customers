import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'ghost';
type ButtonSize = 'sm' | 'md';

/** Padding/type scale. `sm` exists for dense chrome (the app header). */
const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'text-[0.82rem] px-3.5 py-2.5',
  md: 'text-[0.88rem] px-[1.3rem] py-[0.8rem]',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Stretch to the full width of the container. */
  block?: boolean;
  children: ReactNode;
}

/**
 * Accent / hairline button primitive. Hover lift, active press, disabled
 * fade and focus-visible ring all live in the `.vg-btn*` recipes so they
 * are identical everywhere the button is used.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'vg-btn',
        variant === 'primary' ? 'vg-btn-primary' : 'vg-btn-ghost',
        SIZE_CLASS[size],
        block ? 'w-full' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
