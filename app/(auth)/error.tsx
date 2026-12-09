"use client";

import React from 'react';
import { Button } from '@/components/ui';

export default function AuthError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="space-y-4 text-center">
      <h2 className="text-xl font-bold text-text-primary">
        Authentication Error
      </h2>
      <p className="text-sm text-text-muted">
        We couldn&apos;t complete that sign-in step. Please try again.
      </p>
      <Button variant="primary" fullWidth onClick={reset}>
        Retry
      </Button>
    </div>
  );
}
