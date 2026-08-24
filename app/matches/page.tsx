"use client";

import React from 'react';
import { Bookmark, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function MatchesPage() {
  return (
    <main className="flex flex-col min-h-screen max-w-2xl mx-auto md:pl-64 pt-8 px-6 pb-24">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight mb-2">Saved Matches</h1>
        <p className="text-gray-400">Jobs you've swiped right on will appear here.</p>
      </div>

      {/* Placeholder State (Since we don't have a database connected yet) */}
      <div className="flex flex-col items-center justify-center p-12 glass-card border border-slate-800 rounded-3xl text-center mt-10 bg-slate-900/50">
        <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
          <Bookmark className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">No matches yet!</h2>
        <p className="text-sm text-gray-400 mb-6 max-w-sm">
          Head over to the Swipe screen and swipe right on some roles. Your saved jobs will show up here so you can apply.
        </p>
        <Button onClick={() => window.location.href = '/swipe'} variant="primary">
          Start Swiping
        </Button>
      </div>
    </main>
  );
}