import React from 'react';

export type ProgressVariant = 'primary' | 'success' | 'warning' | 'danger';

export interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: ProgressVariant;
  label?: string;
  showValue?: boolean;
  className?: string;
}

const FILL_CLASSES: Record<ProgressVariant, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

export function ProgressBar({
  value,
  max = 100,
  variant = 'primary',
  label,
  showValue = false,
  className = '',
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div className={`w-full ${className}`}>
      {(label || showValue) && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          {label && <span className="text-text-muted font-medium">{label}</span>}
          {showValue && (
            <span className="text-text-primary font-semibold">{clamped}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Progress'}
        className="h-2 w-full bg-surface-elevated rounded-full overflow-hidden border border-border"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${FILL_CLASSES[variant]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
