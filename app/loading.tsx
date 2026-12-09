import React from 'react';
import { CardSkeleton } from '@/components/ui';

export default function AppLoading() {
  return (
    <div className="min-h-screen bg-background p-6 md:p-10 md:pl-72">
      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}
