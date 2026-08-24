import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'purple' | 'outline';
  className?: string;
}

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  const baseStyles = "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium tracking-wide";
  
  const variants = {
    default: "bg-surface-elevated text-gray-300",
    success: "bg-accent-green/10 text-accent-green border border-accent-green/20",
    warning: "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20",
    danger: "bg-accent-red/10 text-accent-red border border-accent-red/20",
    purple: "bg-primary/10 text-primary border border-primary/20",
    outline: "bg-transparent text-gray-400 border border-border"
  };

  return (
    <span className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}