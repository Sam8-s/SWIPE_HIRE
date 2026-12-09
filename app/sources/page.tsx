import React from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';

export const metadata = {
  title: 'Job Sources & Attribution',
};

const PROVIDERS = [
  {
    name: 'Arbeitnow',
    url: 'https://www.arbeitnow.com/',
    description:
      'Public job board API covering tech, European, visa-sponsored, and remote roles. Every listing links back to its original Arbeitnow posting.',
  },
  {
    name: 'Remotive',
    url: 'https://remotive.com/',
    description:
      'Curated remote tech jobs feed. In accordance with Remotive terms, every listing explicitly credits Remotive, links directly to the Remotive posting, and is never republished to third-party aggregators.',
  },
  {
    name: 'Jobicy',
    url: 'https://jobicy.com/',
    description:
      'Remote job listings API providing role categories, experience levels, and compensation data where available, linking directly to the original Jobicy listing.',
  },
  {
    name: 'The Muse',
    url: 'https://www.themuse.com/',
    description:
      'Public jobs API featuring US and global companies across engineering, product, data, and design roles, linking directly back to The Muse job page.',
  },
];

export default function SourcesPage() {
  return (
    <main className="min-h-screen bg-background text-foreground px-6 py-12 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Badge variant="success" icon={<Globe className="w-3.5 h-3.5" />}>
          Data Attribution
        </Badge>
        <Button href="/" variant="ghost" size="sm">
          Back to Home
        </Button>
      </div>

      <div>
        <h1 className="text-3xl font-bold">Job Sources &amp; Attribution</h1>
        <p className="text-sm text-text-secondary mt-2">
          SwipeHire ingests live public job listings from the following
          key-free job feeds and credits each provider on every job card and
          detail view.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PROVIDERS.map((p) => (
          <Card key={p.name} elevated className="p-6 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-text-primary mb-2">
                {p.name}
              </h2>
              <p className="text-sm text-text-secondary leading-relaxed">
                {p.description}
              </p>
            </div>

            <Button
              href={p.url}
              target="_blank"
              variant="secondary"
              size="sm"
              className="self-start"
              iconRight={<ExternalLink className="w-3.5 h-3.5" />}
            >
              Visit {p.name}
            </Button>
          </Card>
        ))}
      </div>
    </main>
  );
}
