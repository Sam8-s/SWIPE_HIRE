"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { getDataMode } from '@/lib/data';
import { useAppState } from '@/lib/store/AppStateContext';
import { Button } from '@/components/ui';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [magicLoading, setMagicLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const router = useRouter();
  const { refreshState } = useAppState();
  const dataMode = getDataMode();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    if (dataMode === 'mock') {
      router.push('/swipe');
      return;
    }

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    await refreshState();
    router.push('/swipe');
    router.refresh();
  };

  const handleMagicLink = async () => {
    if (!email.trim()) {
      setError('Enter your email address first to receive a magic link.');
      return;
    }
    setMagicLoading(true);
    setError(null);
    setInfo(null);

    if (dataMode === 'mock') {
      setInfo('Mock mode active: redirecting directly to Swipe.');
      router.push('/swipe');
      return;
    }

    const supabase = createClient();
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setMagicLoading(false);
    if (otpError) {
      setError(otpError.message);
    } else {
      setInfo('Check your inbox for a magic sign-in link!');
    }
  };

  const handleOAuthSignIn = async (provider: 'google' | 'github') => {
    setError(null);
    if (dataMode === 'mock') {
      router.push('/swipe');
      return;
    }

    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (oauthError) {
      setError(oauthError.message);
    }
  };

  return (
    <form onSubmit={handleLogin} className="w-full flex flex-col items-center">
      <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
      <p className="text-sm text-gray-400 mb-8">Login to your SwipeHire account</p>

      {error && (
        <div className="w-full p-3 mb-4 bg-red-500/10 border border-red-500/50 text-red-400 text-sm rounded-xl text-center">
          {error}
        </div>
      )}

      {info && (
        <div className="w-full p-3 mb-4 bg-emerald-500/10 border border-emerald-500/50 text-emerald-400 text-sm rounded-xl text-center">
          {info}
        </div>
      )}

      <input
        type="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        aria-label="Email address"
        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 text-white rounded-xl mb-4 focus:outline-none focus:border-blue-500 transition-colors"
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        aria-label="Password"
        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 text-white rounded-xl mb-2 focus:outline-none focus:border-blue-500 transition-colors"
      />

      <div className="w-full flex justify-end mb-5">
        <Link
          href="/forgot-password"
          className="text-xs text-blue-400 hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={loading}
        className="mb-3"
      >
        {loading ? 'Logging in...' : 'Log In'}
      </Button>

      <Button
        type="button"
        variant="secondary"
        fullWidth
        isLoading={magicLoading}
        onClick={handleMagicLink}
        className="mb-3"
      >
        {magicLoading ? 'Sending link...' : 'Email me a Magic Link'}
      </Button>

      <div className="w-full grid grid-cols-2 gap-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={() => handleOAuthSignIn('google')}
          className="bg-white text-slate-900 hover:bg-gray-100 hover:text-slate-950 border-white text-xs"
        >
          Google
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => handleOAuthSignIn('github')}
          className="text-xs"
        >
          GitHub
        </Button>
      </div>

      <div className="mt-6 text-sm text-gray-400">
        Don&apos;t have an account?{' '}
        <Link href="/signup" className="text-blue-500 hover:underline font-medium">
          Sign up
        </Link>
      </div>
    </form>
  );
}
