"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  DollarSign,
  ExternalLink,
  MapPin,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { Match, MatchStatus } from '@/types';
import { useAppState } from '@/lib/store/AppStateContext';
import { calculateMatchScore } from '@/lib/matchScore';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { formatJobSalary } from '@/components/cards/SwipeCard';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ProgressBar,
} from '@/components/ui';

const STATUS_TABS: { label: string; value: MatchStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Matched', value: 'matched' },
  { label: 'Applied', value: 'applied' },
  { label: 'Interview', value: 'interview' },
  { label: 'Offer', value: 'offer' },
  { label: 'Rejected', value: 'rejected' },
];

type SortOption = 'score-desc' | 'date-desc' | 'date-asc';

function getStatusBadgeVariant(status: MatchStatus) {
  switch (status) {
    case 'offer':
      return 'success' as const;
    case 'interview':
      return 'info' as const;
    case 'applied':
      return 'warning' as const;
    case 'rejected':
      return 'danger' as const;
    default:
      return 'skill' as const;
  }
}

export default function MatchesPage() {
  const {
    matches,
    profile,
    isHydrated,
    updateMatchStatus,
    removeMatch,
    setActiveJobContext,
  } = useAppState();
  const [activeTab, setActiveTab] = useState<MatchStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('score-desc');
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useFocusTrap(Boolean(selectedMatch), drawerRef);

  useEffect(() => {
    if (!selectedMatch) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMatch(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedMatch]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const list = matches.filter((m) => {
      const matchesTab = activeTab === 'all' || m.status === activeTab;
      const matchesSearch =
        m.job.title.toLowerCase().includes(q) ||
        m.job.company.toLowerCase().includes(q) ||
        m.job.requiredSkills.some((s) => s.toLowerCase().includes(q));
      return matchesTab && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'score-desc') return b.score - a.score;
      const tA = new Date(a.matchedAt).getTime();
      const tB = new Date(b.matchedAt).getTime();
      return sortBy === 'date-desc' ? tB - tA : tA - tB;
    });
  }, [matches, activeTab, searchQuery, sortBy]);

  const activeDetailMatch = useMemo(() => {
    if (!selectedMatch) return null;
    return matches.find((m) => m.id === selectedMatch.id) ?? null;
  }, [matches, selectedMatch]);

  const activeDetailScore = useMemo(() => {
    if (!activeDetailMatch) return null;
    if (activeDetailMatch.scoreBreakdown) {
      const userSkills = new Set(
        profile.skills.map((s) => s.name.toLowerCase())
      );
      const matchedSkills = activeDetailMatch.job.requiredSkills.filter((s) =>
        userSkills.has(s.toLowerCase())
      );
      const missingSkills = activeDetailMatch.job.requiredSkills.filter(
        (s) => !userSkills.has(s.toLowerCase())
      );
      return {
        total: activeDetailMatch.score,
        breakdown: activeDetailMatch.scoreBreakdown,
        matchedSkills,
        missingSkills,
      };
    }
    return calculateMatchScore(profile, activeDetailMatch.job);
  }, [activeDetailMatch, profile]);

  useEffect(() => {
    if (activeDetailMatch && activeDetailScore) {
      setActiveJobContext({
        job: activeDetailMatch.job,
        matchResult: activeDetailScore,
      });
    } else {
      setActiveJobContext(null);
    }
    return () => setActiveJobContext(null);
  }, [activeDetailMatch, activeDetailScore, setActiveJobContext]);

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-background p-6 md:p-10 md:pl-72">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 pb-24 md:p-10 md:pl-72">
      <div className="max-w-4xl mx-auto mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1">Matches</h1>
          <p className="text-text-muted">
            Roles you&apos;ve matched with ({matches.length}).
          </p>
        </div>
        <Button
          href="/swipe"
          variant="secondary"
          size="sm"
          icon={<ArrowLeft className="w-4 h-4" />}
          className="self-start"
        >
          Back to Swiping
        </Button>
      </div>

      <div className="max-w-4xl mx-auto mb-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              placeholder="Search matched roles, companies, or skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search matched roles"
              className="w-full bg-surface border border-border rounded-xl py-2.5 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
            />
          </div>

          <select
            aria-label="Sort matches"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="bg-surface border border-border rounded-xl py-2.5 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
          >
            <option value="score-desc">Sort: Highest Score</option>
            <option value="date-desc">Sort: Newest First</option>
            <option value="date-asc">Sort: Oldest First</option>
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {STATUS_TABS.map((tab) => (
            <Button
              key={tab.value}
              size="sm"
              variant={activeTab === tab.value ? 'primary' : 'secondary'}
              onClick={() => setActiveTab(tab.value)}
              className="rounded-full whitespace-nowrap"
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {filteredMatches.length === 0 ? (
        <div className="max-w-4xl mx-auto">
          <EmptyState
            icon={<Briefcase className="w-8 h-8" />}
            title="No matches found"
            description={
              matches.length === 0
                ? 'Start swiping right on jobs you like to see them here.'
                : 'No matches match your current filter.'
            }
            actionLabel={matches.length === 0 ? 'Find Jobs' : 'Reset Filters'}
            actionHref={matches.length === 0 ? '/swipe' : undefined}
            onAction={
              matches.length === 0
                ? undefined
                : () => {
                    setActiveTab('all');
                    setSearchQuery('');
                  }
            }
          />
        </div>
      ) : (
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredMatches.map((match) => (
            <Card
              key={match.id}
              elevated
              className="p-6 hover:border-primary/50 transition-colors flex flex-col"
            >
              <div className="flex justify-between items-start gap-3 mb-4">
                <div className="flex items-start gap-3 min-w-0">
                  <Avatar
                    src={match.job.logoUrl}
                    name={match.job.company}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-text-primary leading-tight truncate">
                      {match.job.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-indigo-400 font-medium text-sm mt-0.5">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{match.job.company}</span>
                    </div>
                  </div>
                </div>
                <Badge
                  variant={match.score >= 75 ? 'success' : 'warning'}
                  size="sm"
                  className="shrink-0"
                >
                  {match.score}% fit
                </Badge>
              </div>

              <div className="space-y-1.5 mb-4 text-sm">
                <div className="flex items-center gap-2 text-text-muted">
                  <MapPin className="w-4 h-4 shrink-0" /> {match.job.location} (
                  {match.job.workMode})
                </div>
                <div className="flex items-center gap-2 text-emerald-400 font-medium">
                  <DollarSign className="w-4 h-4 shrink-0" />{' '}
                  {formatJobSalary(match.job)}
                </div>
                <div className="flex items-center gap-2 text-text-muted text-xs">
                  <Calendar className="w-3.5 h-3.5 shrink-0" /> Matched{' '}
                  {new Date(match.matchedAt).toLocaleDateString()}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 mb-4">
                <Badge
                  variant={getStatusBadgeVariant(match.status)}
                  size="sm"
                  className="capitalize"
                >
                  {match.status}
                </Badge>

                <div className="flex flex-wrap gap-1.5">
                  {match.job.requiredSkills.slice(0, 2).map((tech) => (
                    <Badge key={tech} variant="neutral" size="sm">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="mt-auto flex items-center gap-2 pt-3 border-t border-border">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => setSelectedMatch(match)}
                >
                  View Details
                </Button>
                {match.job.applyUrl ? (
                  <Button
                    href={match.job.applyUrl}
                    target="_blank"
                    variant="primary"
                    size="sm"
                    iconRight={<ExternalLink className="w-3.5 h-3.5" />}
                  >
                    Apply
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      void updateMatchStatus(match.id, 'applied');
                      toast.success('Marked as applied!');
                    }}
                  >
                    Apply
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Match Detail Drawer */}
      <AnimatePresence>
        {activeDetailMatch && activeDetailScore && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] bg-black/70 backdrop-blur-sm flex justify-end"
            onClick={() => setSelectedMatch(null)}
          >
            <motion.div
              ref={drawerRef}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-background border-l border-border h-full flex flex-col shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-label={`${activeDetailMatch.job.title} match details`}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={activeDetailMatch.job.logoUrl}
                    name={activeDetailMatch.job.company}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h2 className="font-bold text-text-primary truncate">
                      {activeDetailMatch.job.title}
                    </h2>
                    <p className="text-xs text-indigo-400 truncate">
                      {activeDetailMatch.job.company} •{' '}
                      {activeDetailMatch.job.location}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedMatch(null)}
                  aria-label="Close detail drawer"
                  className="rounded-full w-9 h-9 px-0"
                  icon={<X className="w-5 h-5" />}
                />
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
                {/* Status & Actions */}
                <div className="p-4 rounded-2xl bg-surface border border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Application Status
                    </span>
                    <Badge
                      variant={getStatusBadgeVariant(activeDetailMatch.status)}
                      size="sm"
                      className="capitalize"
                    >
                      {activeDetailMatch.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <select
                      aria-label="Update match status"
                      value={activeDetailMatch.status}
                      onChange={(e) => {
                        void updateMatchStatus(
                          activeDetailMatch.id,
                          e.target.value as MatchStatus
                        );
                        toast.success('Status updated');
                      }}
                      className="flex-1 bg-background border border-border rounded-xl px-3 py-2 text-xs text-text-primary capitalize focus:outline-none focus:border-primary"
                    >
                      <option value="matched">Matched</option>
                      <option value="applied">Applied</option>
                      <option value="interview">Interview</option>
                      <option value="offer">Offer</option>
                      <option value="rejected">Rejected</option>
                    </select>

                    {activeDetailMatch.status !== 'matched' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          void updateMatchStatus(
                            activeDetailMatch.id,
                            'matched'
                          );
                          toast('Application withdrawn');
                        }}
                      >
                        Withdraw
                      </Button>
                    )}

                    <Button
                      variant="danger"
                      size="sm"
                      icon={<Trash2 className="w-4 h-4" />}
                      onClick={() => {
                        void removeMatch(activeDetailMatch.id);
                        setSelectedMatch(null);
                        toast('Match removed');
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>

                {/* Match Score Breakdown */}
                <div className="p-4 rounded-2xl bg-surface border border-border space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Match Breakdown
                    </span>
                    <Badge variant="success" size="sm">
                      {activeDetailMatch.score}% Overall
                    </Badge>
                  </div>
                  <ProgressBar
                    label="Skills"
                    value={
                      activeDetailMatch.scoreBreakdown?.skills ??
                      activeDetailScore.breakdown.skills
                    }
                    max={45}
                    showValue
                    variant="primary"
                  />
                  <ProgressBar
                    label="Experience"
                    value={
                      activeDetailMatch.scoreBreakdown?.experience ??
                      activeDetailScore.breakdown.experience
                    }
                    max={20}
                    showValue
                    variant="success"
                  />
                  <ProgressBar
                    label="Role Fit"
                    value={
                      activeDetailMatch.scoreBreakdown?.roleFit ??
                      activeDetailScore.breakdown.roleFit ??
                      0
                    }
                    max={15}
                    showValue
                    variant="primary"
                  />
                  <ProgressBar
                    label="Work Mode & Location"
                    value={
                      (activeDetailMatch.scoreBreakdown?.workMode ??
                        activeDetailScore.breakdown.workMode) +
                      (activeDetailMatch.scoreBreakdown?.location ??
                        activeDetailScore.breakdown.location)
                    }
                    max={10}
                    showValue
                    variant="warning"
                  />
                  <ProgressBar
                    label="Salary"
                    value={
                      activeDetailMatch.scoreBreakdown?.salary ??
                      activeDetailScore.breakdown.salary
                    }
                    max={10}
                    showValue
                    variant="success"
                  />
                </div>

                {/* Skills Comparison */}
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">
                      Matched Skills
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {activeDetailScore.matchedSkills.map((s) => (
                        <Badge key={s} variant="success" size="sm">
                          ✓ {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  {activeDetailScore.missingSkills.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">
                        Missing Skills
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {activeDetailScore.missingSkills.map((s) => (
                          <Badge key={s} variant="warning" size="sm">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">
                    Job Description
                  </h4>
                  <p className="text-text-secondary leading-relaxed whitespace-pre-line">
                    {activeDetailMatch.job.description}
                  </p>
                </div>

                {activeDetailMatch.job.requirements.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">
                      Requirements
                    </h4>
                    <ul className="list-disc pl-5 space-y-1.5 text-text-secondary">
                      {activeDetailMatch.job.requirements.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {activeDetailMatch.job.applyUrl && (
                <div className="p-4 border-t border-border bg-surface">
                  <Button
                    href={activeDetailMatch.job.applyUrl}
                    target="_blank"
                    variant="primary"
                    fullWidth
                    iconRight={<ExternalLink className="w-4 h-4" />}
                  >
                    Apply on External Site
                  </Button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
