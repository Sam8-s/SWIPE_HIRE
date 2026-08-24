"use client";

import React from 'react';
import Link from 'next/link';

export default function SignupPage() {
  return (
    <>
      <h2 className="text-2xl font-bold text-white mb-2">Create an Account</h2>
      <p className="text-sm text-gray-400 mb-8">Join SwipeHire to find your next role</p>
      
      {/* 
        This is a placeholder for your future Auth form. 
        For now, clicking it mimics a successful signup and sends them to Onboarding! 
      */}
      <Link 
        href="/onboarding"
        className="w-full flex justify-center px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 transition-colors"
      >
        Create Account
      </Link>

      <div className="mt-6 text-sm text-gray-400">
        Already have an account?{' '}
        <Link href="/login" className="text-primary hover:underline font-medium">
          Log in
        </Link>
      </div>
    </>
  );
}