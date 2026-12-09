import React from 'react';
import { Skeleton } from '@/components/ui';

export default function AuthLoading() {
  return (
    <div className="w-full space-y-4">
      <Skeleton className="h-7 w-40 mx-auto" />
      <Skeleton className="h-4 w-56 mx-auto" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}
