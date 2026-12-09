"use client";

import React, { useEffect } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button, Card } from '@/components/ui';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('App error boundary caught:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card elevated className="max-w-md w-full p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-text-primary">
            Something went wrong
          </h2>
          <p className="text-sm text-text-muted mt-2">
            An unexpected error occurred while loading this page.
          </p>
        </div>
        <div className="flex gap-3 justify-center">
          <Button
            variant="primary"
            onClick={reset}
            icon={<RotateCcw className="w-4 h-4" />}
          >
            Try again
          </Button>
          <Button variant="secondary" href="/">
            Go Home
          </Button>
        </div>
      </Card>
    </div>
  );
}
