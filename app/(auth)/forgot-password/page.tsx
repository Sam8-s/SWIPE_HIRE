"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { getDataMode } from '@/lib/data';
import { Button } from '@/components/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const dataMode = getDataMode();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (dataMode === 'mock') {
      setSent(true);
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/profile`,
      }
    );

    setLoading(false);
    if (resetError) {
      setError(resetError.message);
    } else {
      setSent(true);
    }
  };

  return (
    <form onSubmit={handleReset} className="w-full flex flex-col items-center">
      <h2 className="text-2xl font-bold text-white mb-2">Reset Password</h2>
      <p className="text-sm text-gray-400 mb-8">
        Enter your email to receive a password reset link
      </p>

      {error && (
        <div className="w-full p-3 mb-4 bg-red-500/10 border border-red-500/50 text-red-400 text-sm rounded-xl text-center">
          {error}
        </div>
      )}

      {sent ? (
        <div className="w-full p-4 mb-6 bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-sm rounded-xl text-center">
          If an account exists for <strong>{email}</strong>, a reset link has
          been sent.
        </div>
      ) : (
        <>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-label="Email address"
            className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 text-white rounded-xl mb-6 focus:outline-none focus:border-blue-500 transition-colors"
          />
          <Button
            type="submit"
            variant="primary"
            fullWidth
            isLoading={loading}
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </Button>
        </>
      )}

      <div className="mt-6 text-sm text-gray-400">
        Remembered it?{' '}
        <Link href="/login" className="text-blue-500 hover:underline font-medium">
          Back to login
        </Link>
      </div>
    </form>
  );
}
