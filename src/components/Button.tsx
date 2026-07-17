import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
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
        'text-[0.88rem] px-[1.3rem] py-[0.8rem]',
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
