"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import {
  Bookmark,
  CheckCircle2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  ExperienceLevel,
  Job,
  MatchScoreResult,
  SwipeAction,
  WorkMode,
} from '@/types';
import { useAppState } from '@/lib/store/AppStateContext';
import { scoreAndSortJobs } from '@/lib/matchScore';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { CardStack } from '@/components/cards/CardStack';
import { Avatar, Badge, Button, CardSkeleton } from '@/components/ui';

interface DeckFilters {
  roleQuery: string;
  locationQuery: string;
  workMode: WorkMode | 'all';
  minSalary: number;
  experienceLevel: ExperienceLevel | 'all';
}

const DEFAULT_FILTERS: DeckFilters = {
  roleQuery: '',
  locationQuery: '',
  workMode: 'all',
  minSalary: 0,
  experienceLevel: 'all',
};

export default function SwipePage() {
  const {
    jobs,
    profile,
    swipes,
    matches,
    isHydrated,
    recordSwipe,
    undoLastSwipe,
    resetSwipes,
    setActiveJobContext,
  } = useAppState();

  const [filters, setFilters] = useState<DeckFilters>(DEFAULT_FILTERS);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [matchModal, setMatchModal] = useState<{
    job: Job;
    matchResult: MatchScoreResult;
  } | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const filterSheetRef = useRef<HTMLDivElement>(null);
  const matchModalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(mobileFiltersOpen, filterSheetRef);
  useFocusTrap(Boolean(matchModal), matchModalRef);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.roleQuery.trim()) count++;
    if (filters.locationQuery.trim()) count++;
    if (filters.workMode !== 'all') count++;
    if (filters.minSalary > 0) count++;
    if (filters.experienceLevel !== 'all') count++;
    return count;
  }, [filters]);

  const deckItems = useMemo(() => {
    const swipedIds = new Set(swipes.map((s) => s.jobId));
    const roleQ = filters.roleQuery.trim().toLowerCase();
    const locQ = filters.locationQuery.trim().toLowerCase();

    const filtered = jobs.filter((job) => {
      if (swipedIds.has(job.id)) return false;

      if (roleQ) {
        const hay = `${job.title} ${job.company} ${job.requiredSkills.join(' ')} ${job.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(roleQ)) return false;
      }

      if (locQ) {
        if (!job.location.toLowerCase().includes(locQ)) return false;
      }

      if (filters.workMode !== 'all' && job.workMode !== filters.workMode) {
        return false;
      }

      if (filters.minSalary > 0) {
        const jobMax = job.salaryMax ?? job.salaryMin ?? 0;
        if (jobMax > 0 && jobMax < filters.minSalary) return false;
        if (jobMax === 0) return false;
      }

      if (
        filters.experienceLevel !== 'all' &&
        job.experienceLevel !== filters.experienceLevel
      ) {
        return false;
      }

      return true;
    });

    return scoreAndSortJobs(profile, filtered).map((entry) => ({
      job: entry.job,
      matchResult: entry.match,
    }));
  }, [jobs, profile, swipes, filters]);

  useEffect(() => {
    const top = deckItems[0];
    setActiveJobContext(top ? { job: top.job, matchResult: top.matchResult } : null);
    return () => setActiveJobContext(null);
  }, [deckItems, setActiveJobContext]);

  useEffect(() => {
    if (!matchModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMatchModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [matchModal]);

  const handleUndo = async () => {
    const undone = await undoLastSwipe();
    if (undone) {
      toast('Undid last swipe');
    } else {
      toast('Nothing to undo');
    }
  };

  const handleSwipe = async (
    job: Job,
    action: SwipeAction,
    matchResult: MatchScoreResult
  ) => {
    await recordSwipe(job, action, matchResult.total, matchResult.breakdown);

    if (action === 'like') {
      setAnnouncement(
        `Matched with ${job.title} at ${job.company}, ${matchResult.total}% match.`
      );
      // Simulate employer confirmation briefly before showing Match modal
      setTimeout(() => {
        setMatchModal({ job, matchResult });
        try {
          void confetti({
            particleCount: 70,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch {
          // ignore confetti canvas issues in headless environments
        }
      }, 300);
    } else if (action === 'save') {
      setAnnouncement(`Saved ${job.title} at ${job.company} to Saved Jobs.`);
      toast.custom(
        (t) => (
          <div className="bg-surface border border-border text-text-primary px-4 py-3 rounded-2xl shadow-card flex items-center gap-3">
            <Bookmark className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="text-sm font-medium">
              Saved <strong>{job.title}</strong>
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                toast.dismiss(t.id);
                void handleUndo();
              }}
              className="h-7 px-2.5 text-xs text-indigo-300"
            >
              Undo
            </Button>
          </div>
        ),
        { duration: 3500 }
      );
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6 md:pl-64">
        <div className="w-full max-w-md">
          <CardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground px-4 pt-4 pb-24 md:pt-8 md:pb-10 md:pl-72 md:pr-8">
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
      <div className="max-w-4xl mx-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-2xl font-bold text-text-primary tracking-tight">
              Discover Jobs
            </h1>
            <p className="text-xs text-text-muted">
              Ordered by your live match score
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMobileFiltersOpen(true)}
              icon={<SlidersHorizontal className="w-4 h-4" />}
              className="md:hidden rounded-full"
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>

            <Button
              href="/matches"
              variant="secondary"
              size="sm"
              icon={<Bookmark className="w-4 h-4" />}
              className="rounded-full"
            >
              Matches ({matches.length})
            </Button>
          </div>
        </div>

        {/* Desktop Filter Bar */}
        <div className="hidden md:grid grid-cols-12 gap-2.5 mb-6 p-3 rounded-2xl bg-surface/80 border border-border">
          <div className="col-span-3 relative">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Role, skill, company..."
              value={filters.roleQuery}
              onChange={(e) =>
                setFilters((f) => ({ ...f, roleQuery: e.target.value }))
              }
              aria-label="Filter by role or skill"
              className="w-full bg-background border border-border rounded-xl py-2 pl-8 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
            />
          </div>

          <div className="col-span-2">
            <input
              type="text"
              placeholder="Location..."
              value={filters.locationQuery}
              onChange={(e) =>
                setFilters((f) => ({ ...f, locationQuery: e.target.value }))
              }
              aria-label="Filter by location"
              className="w-full bg-background border border-border rounded-xl py-2 px-3 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
            />
          </div>

          <div className="col-span-2">
            <select
              aria-label="Filter by work mode"
              value={filters.workMode}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  workMode: e.target.value as DeckFilters['workMode'],
                }))
              }
              className="w-full bg-background border border-border rounded-xl py-2 px-2.5 text-xs text-text-primary focus:outline-none focus:border-primary"
            >
              <option value="all">All modes</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">Onsite</option>
            </select>
          </div>

          <div className="col-span-2">
            <select
              aria-label="Filter by minimum salary"
              value={filters.minSalary}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  minSalary: Number(e.target.value),
                }))
              }
              className="w-full bg-background border border-border rounded-xl py-2 px-2.5 text-xs text-text-primary focus:outline-none focus:border-primary"
            >
              <option value={0}>Any salary</option>
              <option value={60000}>$60k+</option>
              <option value={90000}>$90k+</option>
              <option value={120000}>$120k+</option>
              <option value={150000}>$150k+</option>
            </select>
          </div>

          <div className="col-span-2">
            <select
              aria-label="Filter by experience level"
              value={filters.experienceLevel}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  experienceLevel: e.target
                    .value as DeckFilters['experienceLevel'],
                }))
              }
              className="w-full bg-background border border-border rounded-xl py-2 px-2.5 text-xs text-text-primary focus:outline-none focus:border-primary"
            >
              <option value="all">All levels</option>
              <option value="intern">Intern</option>
              <option value="entry">Entry</option>
              <option value="junior">Junior</option>
              <option value="mid">Mid</option>
              <option value="senior">Senior</option>
              <option value="lead">Lead</option>
            </select>
          </div>

          <div className="col-span-1 flex items-center justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              disabled={activeFilterCount === 0}
              aria-label="Reset filters"
              title="Reset filters"
              className="h-8 px-2 text-xs"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
            />
          </div>
        </div>

        {/* Card Stack */}
        <CardStack
          items={deckItems}
          totalCount={jobs.length}
          swipedCount={swipes.length}
          canUndo={swipes.length > 0}
          keyboardDisabled={Boolean(matchModal) || mobileFiltersOpen}
          onSwipe={handleSwipe}
          onUndo={handleUndo}
          onReset={() => {
            void resetSwipes();
            toast.success('Deck reset!');
          }}
          onAdjustFilters={() => {
            setFilters(DEFAULT_FILTERS);
            setMobileFiltersOpen(true);
          }}
        />
      </div>

      {/* Mobile Filter Sheet */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-sm flex items-end md:hidden"
            onClick={() => setMobileFiltersOpen(false)}
          >
            <motion.div
              ref={filterSheetRef}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-surface border-t border-border rounded-t-3xl p-6 space-y-4"
              role="dialog"
              aria-label="Filter jobs"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-text-primary">
                  Filter Jobs
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="w-8 h-8 px-0 rounded-full"
                  icon={<X className="w-4 h-4" />}
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-text-muted block mb-1">
                    Role / Skill
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. React, ML Engineer..."
                    value={filters.roleQuery}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, roleQuery: e.target.value }))
                    }
                    className="w-full bg-background border border-border rounded-xl py-2.5 px-3 text-sm text-text-primary"
                  />
                </div>

                <div>
                  <label className="text-xs text-text-muted block mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. San Francisco, Remote..."
                    value={filters.locationQuery}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        locationQuery: e.target.value,
                      }))
                    }
                    className="w-full bg-background border border-border rounded-xl py-2.5 px-3 text-sm text-text-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-text-muted block mb-1">
                      Work Mode
                    </label>
                    <select
                      value={filters.workMode}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          workMode: e.target.value as DeckFilters['workMode'],
                        }))
                      }
                      className="w-full bg-background border border-border rounded-xl py-2.5 px-3 text-sm text-text-primary"
                    >
                      <option value="all">All</option>
                      <option value="remote">Remote</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="onsite">Onsite</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-text-muted block mb-1">
                      Level
                    </label>
                    <select
                      value={filters.experienceLevel}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          experienceLevel: e.target
                            .value as DeckFilters['experienceLevel'],
                        }))
                      }
                      className="w-full bg-background border border-border rounded-xl py-2.5 px-3 text-sm text-text-primary"
                    >
                      <option value="all">All</option>
                      <option value="intern">Intern</option>
                      <option value="entry">Entry</option>
                      <option value="junior">Junior</option>
                      <option value="mid">Mid</option>
                      <option value="senior">Senior</option>
                      <option value="lead">Lead</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-text-muted block mb-1">
                    Minimum Salary
                  </label>
                  <select
                    value={filters.minSalary}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        minSalary: Number(e.target.value),
                      }))
                    }
                    className="w-full bg-background border border-border rounded-xl py-2.5 px-3 text-sm text-text-primary"
                  >
                    <option value={0}>Any salary</option>
                    <option value={60000}>$60k+</option>
                    <option value={90000}>$90k+</option>
                    <option value={120000}>$120k+</option>
                    <option value={150000}>$150k+</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                >
                  Clear
                </Button>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => setMobileFiltersOpen(false)}
                >
                  Show {deckItems.length} Jobs
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* "It's a match!" Modal */}
      <AnimatePresence>
        {matchModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setMatchModal(null)}
          >
            <motion.div
              ref={matchModalRef}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-surface border border-border rounded-3xl p-6 text-center shadow-2xl space-y-5"
              role="dialog"
              aria-modal="true"
              aria-label="It's a match!"
            >
              <div className="flex justify-center">
                <Badge
                  variant="success"
                  size="lg"
                  icon={<Sparkles className="w-4 h-4" />}
                >
                  It&apos;s a Match!
                </Badge>
              </div>

              <div className="flex flex-col items-center gap-3">
                <Avatar
                  src={matchModal.job.logoUrl}
                  name={matchModal.job.company}
                  size="xl"
                />
                <div>
                  <h2 className="text-2xl font-extrabold text-text-primary">
                    {matchModal.job.title}
                  </h2>
                  <p className="text-sm text-indigo-400 font-medium">
                    {matchModal.job.company} • {matchModal.job.location}
                  </p>
                </div>
              </div>

              <div className="bg-background/80 border border-border rounded-2xl p-4 flex items-center justify-around">
                <div>
                  <p className="text-2xl font-extrabold text-emerald-400">
                    {matchModal.matchResult.total}%
                  </p>
                  <p className="text-[11px] text-text-muted uppercase tracking-wider">
                    Match Score
                  </p>
                </div>
                <div className="h-8 w-px bg-border" />
                <div>
                  <p className="text-2xl font-extrabold text-text-primary flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    {matchModal.matchResult.matchedSkills.length}
                  </p>
                  <p className="text-[11px] text-text-muted uppercase tracking-wider">
                    Skills Matched
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setMatchModal(null)}
                >
                  Keep Swiping
                </Button>
                <Button
                  href="/matches"
                  variant="primary"
                  fullWidth
                  onClick={() => setMatchModal(null)}
                >
                  View Matches
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
