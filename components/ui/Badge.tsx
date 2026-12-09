import React from 'react';

export type BadgeVariant =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'info'
  | 'skill'
  | 'danger'
  | 'outline'
  | 'default'
  | 'purple';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: React.ReactNode;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-800 text-slate-200 border border-slate-700',
  default: 'bg-slate-800 text-slate-200 border border-slate-700',
  success: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  info: 'bg-blue-500/15 text-blue-300 border border-blue-500/30',
  skill: 'bg-indigo-500/15 text-indigo-200 border border-indigo-500/35',
  purple: 'bg-indigo-500/15 text-indigo-200 border border-indigo-500/35',
  danger: 'bg-red-500/15 text-red-300 border border-red-500/30',
  outline: 'bg-transparent text-slate-300 border border-border',
};

const SIZE_STYLES: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[11px] gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
  lg: 'px-3 py-1.5 text-sm gap-1.5',
};

export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
}: BadgeProps) {
  const baseStyles =
    'inline-flex items-center rounded-full font-medium tracking-wide leading-none';

  return (
    <span
      className={`${baseStyles} ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
    >
      {icon && (
        <span className="shrink-0 inline-flex items-center" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}
