"use client";

import React from 'react';
import Link from 'next/link';

export default function LoginPage() {
  return (
    <>
      <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
      <p className="text-sm text-gray-400 mb-8">Login to your SwipeHire account</p>
      
      {/* Replace this button with your actual form inputs later */}
      <Link 
        href="/swipe" 
        className="w-full px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 transition-colors block"
      >
        Go to App (Bypass Login)
      </Link>

      <div className="mt-6 text-sm text-gray-400">
        Don't have an account?{' '}
        <Link href="/signup" className="text-primary hover:underline font-medium">
          Sign up
        </Link>
      </div>
    </>
  );
}