'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  loading?: boolean;
  icon?: ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--brand)] text-white border border-transparent hover:bg-[var(--brand-deep)] active:scale-[0.98] shadow-[0_2px_8px_rgba(50,16,24,0.14)]',
  secondary:
    'bg-[var(--surface)] text-[var(--text)] border border-[var(--border-strong)] hover:bg-[var(--brand-soft)] hover:border-[var(--brand)]/35 active:scale-[0.98]',
  ghost:
    'bg-transparent text-[var(--text)] border border-transparent hover:bg-[var(--brand-soft)]/70 active:scale-[0.98]',
  danger:
    'bg-[#FCE7E7] text-[#9B292B] border border-[#9B292B]/25 hover:bg-[#f9d7d7] active:scale-[0.98]',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-11 sm:min-h-10 px-3 text-[12px] sm:text-[13px] rounded-[11px]',
  md: 'min-h-11 px-3.5 sm:px-4 text-[12.5px] sm:text-[13px] rounded-[var(--radius-control)]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      children,
      className = '',
      disabled,
      type = 'button',
      ...rest
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 select-none ${
          isDisabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
        } ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...rest}
      >
        {loading ? (
          <LoaderCircle size={16} className="animate-spin shrink-0" aria-hidden />
        ) : icon ? (
          <span className="shrink-0 inline-flex items-center" aria-hidden>
            {icon}
          </span>
        ) : null}
        <span>{children}</span>
      </button>
    );
  }
);
Button.displayName = 'Button';

export function PrimaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="primary" />;
}

export function SecondaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="secondary" />;
}

export function GhostButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="ghost" />;
}

export function DangerButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="danger" />;
}
