"use client";

import React from 'react';
import toast, { Toaster } from 'react-hot-toast';

export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 3200,
        style: {
          background: '#111827',
          color: '#f8fafc',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: '0.875rem',
          fontSize: '0.875rem',
        },
      }}
    />
  );
}

export const showToast = {
  success: (message: string) =>
    toast.success(message, {
      ariaProps: { role: 'status', 'aria-live': 'polite' },
    }),
  error: (message: string) =>
    toast.error(message, {
      ariaProps: { role: 'alert', 'aria-live': 'assertive' },
    }),
  info: (message: string) =>
    toast(message, {
      ariaProps: { role: 'status', 'aria-live': 'polite' },
    }),
};
