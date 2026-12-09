import React from 'react';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/ui';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <EmptyState
        icon={<Compass className="w-8 h-8 text-indigo-400" />}
        title="Page not found"
        description="The page you're looking for doesn't exist or has moved."
        actionLabel="Back to SwipeHire"
        actionHref="/"
      />
    </div>
  );
}
