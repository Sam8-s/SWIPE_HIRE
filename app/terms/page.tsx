import React from 'react';
import { FileText } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';

export const metadata = {
  title: 'Terms of Service',
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground px-6 py-12 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Badge variant="neutral" icon={<FileText className="w-3.5 h-3.5" />}>
          Terms of Service
        </Badge>
        <Button href="/" variant="ghost" size="sm">
          Back to Home
        </Button>
      </div>

      <h1 className="text-3xl font-bold">SwipeHire Terms of Service</h1>
      <p className="text-sm text-text-muted">Last updated: December 2026</p>

      <Card className="p-6 space-y-4 text-sm text-text-secondary leading-relaxed">
        <section>
          <h2 className="font-bold text-text-primary mb-1">
            1. Job Discovery &amp; External Applications
          </h2>
          <p>
            SwipeHire aggregates publicly available job listings from partner
            feeds for personal career discovery. Applying to a role opens the
            original employer or provider listing; SwipeHire does not guarantee
            employment outcomes or listing availability.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-text-primary mb-1">
            2. AI-Generated Guidance
          </h2>
          <p>
            Readiness scores, roadmap suggestions, and AI Copilot responses are
            advisory tools. Please review generated cover letters, code advice,
            and career recommendations before submitting applications.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-text-primary mb-1">
            3. Acceptable Use
          </h2>
          <p>
            Do not scrape, redistribute, or repost third-party job listings from
            SwipeHire onto external job boards, and do not attempt to bypass
            authentication, rate limits, or security controls.
          </p>
        </section>
      </Card>
    </main>
  );
}
