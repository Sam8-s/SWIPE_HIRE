"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { getDataMode } from '@/lib/data';
import { useAppState } from '@/lib/store/AppStateContext';
import { Button } from '@/components/ui';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const router = useRouter();
  const { refreshState } = useAppState();
  const dataMode = getDataMode();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please try again.');
      return;
    }

    setLoading(true);
    setError(null);
    setInfo(null);

    if (dataMode === 'mock') {
      router.push('/onboarding');
      return;
    }

    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (!data.session) {
      setInfo('Account created! Check your email to confirm, then log in.');
      setLoading(false);
      return;
    }

    await refreshState();
    router.push('/onboarding');
    router.refresh();
  };

  const handleOAuthSignUp = async (provider: 'google' | 'github') => {
    setError(null);
    if (dataMode === 'mock') {
      router.push('/onboarding');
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
    <form onSubmit={handleSignUp} className="w-full flex flex-col items-center">
      <h2 className="text-2xl font-bold text-white mb-2">Create an Account</h2>
      <p className="text-sm text-gray-400 mb-8">
        Join SwipeHire to find your next role
      </p>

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
        placeholder="Password (min 6 characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={6}
        aria-label="Password"
        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 text-white rounded-xl mb-4 focus:outline-none focus:border-blue-500 transition-colors"
      />

      <input
        type="password"
        placeholder="Recheck Password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
        minLength={6}
        aria-label="Confirm password"
        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 text-white rounded-xl mb-6 focus:outline-none focus:border-blue-500 transition-colors"
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={loading}
        className="mb-3"
      >
        {loading ? 'Creating Account...' : 'Sign Up'}
      </Button>

      <div className="w-full grid grid-cols-2 gap-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={() => handleOAuthSignUp('google')}
          className="bg-white text-slate-900 hover:bg-gray-100 hover:text-slate-950 border-white text-xs"
        >
          Google
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => handleOAuthSignUp('github')}
          className="text-xs"
        >
          GitHub
        </Button>
      </div>

      <div className="mt-6 text-sm text-gray-400">
        Already have an account?{' '}
        <Link href="/login" className="text-blue-500 hover:underline font-medium">
          Log in
        </Link>
      </div>
    </form>
  );
}
