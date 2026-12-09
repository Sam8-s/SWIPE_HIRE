import React from 'react';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  src?: string | null;
  name?: string;
  alt?: string;
  size?: AvatarSize;
  className?: string;
}

const SIZE_MAP: Record<AvatarSize, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

function getInitials(name?: string): string {
  if (!name) return 'SH';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  src,
  name,
  alt,
  size = 'md',
  className = '',
}: AvatarProps) {
  return (
    <div
      className={`rounded-full bg-surface-elevated border border-border overflow-hidden flex items-center justify-center font-bold text-slate-200 shrink-0 ${SIZE_MAP[size]} ${className}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt ?? name ?? 'Avatar'}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-label={alt ?? name ?? 'Avatar'}>{getInitials(name)}</span>
      )}
    </div>
  );
}
