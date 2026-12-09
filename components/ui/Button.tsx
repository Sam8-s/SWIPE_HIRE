import React from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'outline';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  asChild?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-primary hover:bg-primary-hover text-white shadow-glow focus-visible:ring-primary',
  secondary:
    'bg-surface-elevated hover:bg-slate-700 text-white border border-border focus-visible:ring-slate-400',
  ghost:
    'bg-transparent hover:bg-white/10 text-gray-200 hover:text-white focus-visible:ring-slate-400',
  danger:
    'bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25 focus-visible:ring-red-400',
  outline:
    'bg-transparent border border-border hover:border-slate-400 hover:bg-white/5 text-gray-200 hover:text-white focus-visible:ring-primary',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-13 py-3.5 px-7 text-base gap-2.5',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = '',
      variant = 'primary',
      size = 'md',
      isLoading = false,
      loading = false,
      fullWidth = false,
      icon,
      iconRight,
      href,
      target,
      rel,
      asChild = false,
      children,
      disabled,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const busy = isLoading || loading;
    const isDisabled = Boolean(disabled || busy);

    const baseStyles =
      'inline-flex items-center justify-center font-semibold transition-all duration-200 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] cursor-pointer';

    const classes = `${baseStyles} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${isDisabled ? 'opacity-50 pointer-events-none' : ''} ${className}`;

    const content = (
      <>
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
        ) : icon ? (
          <span className="shrink-0 inline-flex items-center" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        {children}
        {!busy && iconRight ? (
          <span className="shrink-0 inline-flex items-center" aria-hidden="true">
            {iconRight}
          </span>
        ) : null}
      </>
    );

    if (asChild && React.isValidElement<{ className?: string }>(children)) {
      return React.cloneElement(children, {
        className: `${classes} ${children.props.className ?? ''}`.trim(),
      });
    }

    if (href) {
      const isExternal =
        href.startsWith('http://') ||
        href.startsWith('https://') ||
        href.startsWith('mailto:') ||
        target === '_blank';

      if (isExternal) {
        return (
          <a
            href={href}
            target={target ?? '_blank'}
            rel={rel ?? 'noopener noreferrer'}
            aria-disabled={isDisabled}
            className={classes}
          >
            {content}
          </a>
        );
      }

      return (
        <Link href={href} aria-disabled={isDisabled} className={classes}>
          {content}
        </Link>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        className={classes}
        disabled={isDisabled}
        {...props}
      >
        {content}
      </button>
    );
  }
);

Button.displayName = 'Button';
