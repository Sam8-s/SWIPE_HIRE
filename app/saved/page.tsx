"use client";

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRightCircle,
  DollarSign,
  ExternalLink,
  HeartCrack,
  MapPin,
  Search,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppState } from '@/lib/store/AppStateContext';
import { calculateMatchScore } from '@/lib/matchScore';
import { formatJobSalary } from '@/components/cards/SwipeCard';
import { Avatar, Badge, Button, Card, EmptyState } from '@/components/ui';

type SavedSortOption = 'score-desc' | 'date-desc' | 'company-asc';

export default function SavedJobsPage() {
  const { savedJobs, profile, removeSavedJob, moveSavedToMatches } =
    useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SavedSortOption>('score-desc');

  const filteredSaved = useMemo(() => {
    const query = searchQuery.toLowerCase();
    const list = savedJobs
      .filter((item) => {
        return (
          item.job.title.toLowerCase().includes(query) ||
          item.job.company.toLowerCase().includes(query) ||
          item.job.requiredSkills.some((s) => s.toLowerCase().includes(query))
        );
      })
      .map((item) => ({
        item,
        score: calculateMatchScore(profile, item.job).total,
      }));

    return list.sort((a, b) => {
      if (sortBy === 'score-desc') return b.score - a.score;
      if (sortBy === 'company-asc')
        return a.item.job.company.localeCompare(b.item.job.company);
      return (
        new Date(b.item.savedAt).getTime() - new Date(a.item.savedAt).getTime()
      );
    });
  }, [savedJobs, profile, searchQuery, sortBy]);

  const handleMoveToMatches = (jobId: string) => {
    void moveSavedToMatches(jobId);
    toast.success('Moved to Matches!');
  };

  const handleRemove = (jobId: string) => {
    void removeSavedJob(jobId);
    toast('Removed from saved jobs');
  };

  return (
    <main className="min-h-screen bg-background text-foreground p-6 pb-24 md:p-10 md:pl-72">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h1 className="text-3xl font-bold text-text-primary tracking-tight">
                Saved Jobs
              </h1>
              <p className="text-sm text-text-muted">
                {savedJobs.length} bookmarked role
                {savedJobs.length === 1 ? '' : 's'}
              </p>
            </div>
            <Button href="/swipe" variant="secondary" size="sm">
              Back to Swiping
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input
                type="text"
                placeholder="Search company, role, or skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search saved jobs"
                className="w-full bg-surface border border-border rounded-xl py-2.5 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>

            <select
              aria-label="Sort saved jobs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SavedSortOption)}
              className="bg-surface border border-border rounded-xl py-2.5 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
            >
              <option value="score-desc">Sort: Highest Score</option>
              <option value="date-desc">Sort: Recently Saved</option>
              <option value="company-asc">Sort: Company A–Z</option>
            </select>
          </div>
        </div>

        <AnimatePresence mode="popLayout">
          {filteredSaved.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredSaved.map(({ item: saved, score }) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  key={saved.id}
                >
                  <Card elevated className="p-5 flex flex-col gap-4 h-full">
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <Avatar
                          src={saved.job.logoUrl}
                          name={saved.job.company}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-indigo-400 truncate">
                            {saved.job.company}
                          </p>
                          <h3 className="text-base font-bold text-text-primary leading-snug truncate">
                            {saved.job.title}
                          </h3>
                        </div>
                      </div>

                      <Badge
                        variant={
                          score >= 80
                            ? 'success'
                            : score >= 60
                              ? 'warning'
                              : 'danger'
                        }
                        size="sm"
                        className="shrink-0"
                      >
                        {score}% match
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Badge
                        variant="outline"
                        size="sm"
                        icon={<MapPin className="w-3 h-3" />}
                      >
                        {saved.job.location} ({saved.job.workMode})
                      </Badge>
                      <Badge
                        variant="outline"
                        size="sm"
                        icon={<DollarSign className="w-3 h-3" />}
                      >
                        {formatJobSalary(saved.job)}
                      </Badge>
                    </div>

                    {saved.notes && (
                      <p className="text-xs text-text-muted italic">
                        {saved.notes}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {saved.job.requiredSkills.slice(0, 4).map((skill) => (
                        <Badge key={skill} variant="skill" size="sm">
                          {skill}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-3 mt-auto border-t border-border">
                      {saved.job.applyUrl && (
                        <Button
                          href={saved.job.applyUrl}
                          target="_blank"
                          variant="primary"
                          size="sm"
                          iconRight={<ExternalLink className="w-3.5 h-3.5" />}
                        >
                          Apply
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<ArrowRightCircle className="w-3.5 h-3.5" />}
                        onClick={() => handleMoveToMatches(saved.job.id)}
                      >
                        Move to matches
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => handleRemove(saved.job.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <EmptyState
                icon={<HeartCrack className="w-8 h-8" />}
                title="No saved jobs found"
                description={
                  searchQuery
                    ? "We couldn't find any saved jobs matching your search."
                    : 'Swipe up on jobs in Job Swipe to bookmark them here.'
                }
                actionLabel={searchQuery ? 'Clear Search' : 'Explore Jobs'}
                actionHref={searchQuery ? undefined : '/swipe'}
                onAction={searchQuery ? () => setSearchQuery('') : undefined}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
