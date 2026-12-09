import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';

export const metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background text-foreground px-6 py-12 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Badge variant="info" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
          Privacy Policy
        </Badge>
        <Button href="/" variant="ghost" size="sm">
          Back to Home
        </Button>
      </div>

      <h1 className="text-3xl font-bold">SwipeHire Privacy Policy</h1>
      <p className="text-sm text-text-muted">Last updated: December 2026</p>

      <Card className="p-6 space-y-4 text-sm text-text-secondary leading-relaxed">
        <section>
          <h2 className="font-bold text-text-primary mb-1">
            1. Data We Collect
          </h2>
          <p>
            SwipeHire stores only the account and career profile data you
            explicitly provide (name, email, skills, education, experience,
            preferences, swipes, matches, saved jobs, roadmap progress, and
            optional resume files).
          </p>
        </section>

        <section>
          <h2 className="font-bold text-text-primary mb-1">
            2. Row Level Security &amp; Isolation
          </h2>
          <p>
            All user-owned database tables and resume storage buckets are
            protected with PostgreSQL Row Level Security (RLS), ensuring your
            profile, swipes, matches, roadmap, and chat history are accessible
            only to your authenticated account.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-text-primary mb-1">
            3. AI Copilot Data Minimization
          </h2>
          <p>
            When you use the AI Copilot, SwipeHire strips private contact
            details (email address, resume files, and external profile URLs)
            before sending career context to the Gemini API.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-text-primary mb-1">
            4. Account &amp; Data Deletion
          </h2>
          <p>
            You may permanently delete your account, uploaded resumes, and all
            associated rows at any time from your{' '}
            <Link href="/profile" className="text-indigo-400 hover:underline">
              Profile settings
            </Link>
            .
          </p>
        </section>
      </Card>
    </main>
  );
}
