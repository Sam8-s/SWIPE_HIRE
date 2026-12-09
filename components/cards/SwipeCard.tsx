"use client";

import React, { useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  PanInfo,
  useAnimation,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import {
  Briefcase,
  Check,
  ChevronUp,
  DollarSign,
  ExternalLink,
  MapPin,
  X,
} from 'lucide-react';
import type { Job, MatchScoreResult } from '@/types';
import { Avatar, Badge, Button, ProgressBar } from '@/components/ui';

const SOURCE_LABELS: Record<string, string> = {
  arbeitnow: 'Arbeitnow',
  remotive: 'Remotive',
  jobicy: 'Jobicy',
  muse: 'The Muse',
  mock: 'Curated',
};

export function formatJobSalary(job: Job): string {
  const sym =
    job.currency === 'EUR'
      ? '€'
      : job.currency === 'GBP'
        ? '£'
        : job.currency === 'INR'
          ? '₹'
          : '$';
  if (job.salaryMin && job.salaryMax) {
    return `${sym}${Math.round(job.salaryMin / 1000)}k – ${sym}${Math.round(job.salaryMax / 1000)}k`;
  }
  if (job.salaryMin) {
    return `${sym}${Math.round(job.salaryMin / 1000)}k+`;
  }
  return 'Competitive';
}

export interface SwipeCardProps {
  job: Job;
  matchResult: MatchScoreResult;
  isTop: boolean;
  index: number;
  exitDirection: 'left' | 'right' | 'up' | null;
  onSwipe: (direction: 'left' | 'right' | 'up') => void;
}

export const SwipeCard = React.forwardRef<HTMLDivElement, SwipeCardProps>(
  function SwipeCard(
    {
      job,
      matchResult,
      isTop,
      index,
      exitDirection,
      onSwipe,
    },
    ref
  ) {
  const [expanded, setExpanded] = useState(false);
  const controls = useAnimation();
  const prefersReducedMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotate = useTransform(x, [-300, 300], [-15, 15]);
  const likeOpacity = useTransform(x, [30, 140], [0, 1]);
  const passOpacity = useTransform(x, [-30, -140], [0, 1]);
  const saveOpacity = useTransform(y, [-30, -140], [0, 1]);

  const scale = isTop ? 1 : 1 - index * 0.04;
  const yOffset = isTop ? 0 : index * 12;

  useEffect(() => {
    void controls.start({
      scale,
      opacity: 1,
      y: yOffset,
      x: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { type: 'spring', stiffness: 300, damping: 24 },
    });
  }, [controls, scale, yOffset, prefersReducedMotion]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  const score = matchResult.total;
  const ringRadius = 20;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (score / 100) * ringCircumference;
  const scoreStrokeClass =
    score >= 80
      ? 'text-emerald-400'
      : score >= 60
        ? 'text-amber-400'
        : 'text-red-400';

  const handleDragEnd = async (
    _e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const threshold = 100;
    const velocity = info.velocity;

    if (info.offset.x > threshold || velocity.x > 800) {
      await controls.start({
        x: 520,
        opacity: 0,
        transition: { duration: prefersReducedMotion ? 0.05 : 0.2 },
      });
      onSwipe('right');
    } else if (info.offset.x < -threshold || velocity.x < -800) {
      await controls.start({
        x: -520,
        opacity: 0,
        transition: { duration: prefersReducedMotion ? 0.05 : 0.2 },
      });
      onSwipe('left');
    } else if (info.offset.y < -threshold || velocity.y < -800) {
      await controls.start({
        y: -520,
        opacity: 0,
        transition: { duration: prefersReducedMotion ? 0.05 : 0.2 },
      });
      onSwipe('up');
    } else {
      void controls.start({
        x: 0,
        y: 0,
        transition: prefersReducedMotion
          ? { duration: 0.05 }
          : { type: 'spring', stiffness: 320, damping: 24 },
      });
    }
  };

  const handleCardClick = () => {
    if (isTop && Math.abs(x.get()) < 6 && Math.abs(y.get()) < 6) {
      setExpanded(true);
    }
  };

  const exitAnimation = {
    x: exitDirection === 'left' ? -520 : exitDirection === 'right' ? 520 : 0,
    y: exitDirection === 'up' ? -520 : 0,
    opacity: 0,
    transition: { duration: prefersReducedMotion ? 0.05 : 0.22 },
  };

  const sourceLabel = SOURCE_LABELS[job.source ?? 'mock'] ?? 'Curated';

  return (
    <motion.div
      ref={ref}
      className="absolute inset-0 will-change-transform"
      style={{
        x: isTop ? x : 0,
        y: isTop ? y : 0,
        rotate: isTop ? rotate : 0,
        zIndex: 30 - index,
      }}
      drag={isTop && !expanded}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.65}
      onDragEnd={handleDragEnd}
      animate={controls}
      exit={exitAnimation}
      initial={{ scale: 0.94, opacity: 0 }}
    >
      <div
        className="relative w-full h-full bg-surface rounded-3xl overflow-hidden shadow-card border border-border flex flex-col"
        onClick={!expanded ? handleCardClick : undefined}
        style={{ cursor: expanded ? 'default' : isTop ? 'grab' : 'auto' }}
      >
        {/* Drag Overlay Stamps */}
        <motion.div
          style={{ opacity: likeOpacity }}
          className="absolute inset-0 z-20 bg-emerald-500/15 pointer-events-none flex items-start justify-start p-7"
        >
          <div className="border-4 border-emerald-400 text-emerald-300 font-extrabold text-2xl tracking-widest px-4 py-1.5 rounded-xl -rotate-12 bg-slate-950/70">
            LIKE
          </div>
        </motion.div>

        <motion.div
          style={{ opacity: passOpacity }}
          className="absolute inset-0 z-20 bg-red-500/15 pointer-events-none flex items-start justify-end p-7"
        >
          <div className="border-4 border-red-400 text-red-300 font-extrabold text-2xl tracking-widest px-4 py-1.5 rounded-xl rotate-12 bg-slate-950/70">
            PASS
          </div>
        </motion.div>

        <motion.div
          style={{ opacity: saveOpacity }}
          className="absolute inset-0 z-20 bg-indigo-500/15 pointer-events-none flex items-end justify-center pb-16"
        >
          <div className="border-4 border-indigo-400 text-indigo-200 font-extrabold text-xl tracking-widest px-5 py-1.5 rounded-xl bg-slate-950/80">
            SAVE FOR LATER
          </div>
        </motion.div>

        {/* Card Front */}
        <div className="flex flex-col h-full p-5 sm:p-6">
          {/* Header: Logo, Company, Title, Match Score Ring */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-start gap-3 min-w-0">
              <Avatar
                src={job.logoUrl}
                name={job.company}
                size="md"
                className="mt-0.5"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-indigo-400 truncate">
                  {job.company}
                </p>
                <h2 className="text-xl font-bold text-text-primary leading-snug line-clamp-2">
                  {job.title}
                </h2>
              </div>
            </div>

            {/* Match Score Ring */}
            <div
              className="relative w-12 h-12 shrink-0 flex items-center justify-center"
              aria-label={`${score}% match`}
            >
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="transparent"
                  className="text-surface-elevated"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="transparent"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  className={scoreStrokeClass}
                />
              </svg>
              <span className="absolute text-xs font-bold text-text-primary">
                {score}%
              </span>
            </div>
          </div>

          {/* Meta Badges */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            <Badge
              variant="outline"
              size="sm"
              icon={<MapPin className="w-3 h-3" />}
            >
              {job.location} • {job.workMode}
            </Badge>
            <Badge
              variant="outline"
              size="sm"
              icon={<Briefcase className="w-3 h-3" />}
            >
              {job.experienceLevel}
            </Badge>
            <Badge
              variant="success"
              size="sm"
              icon={<DollarSign className="w-3 h-3" />}
            >
              {formatJobSalary(job)}
            </Badge>
          </div>

          {/* Skills Preview */}
          <div className="mb-4">
            <h3 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-2">
              Skills Match ({matchResult.matchedSkills.length}/
              {job.requiredSkills.length || 0})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {matchResult.matchedSkills.slice(0, 4).map((skill) => (
                <Badge
                  key={skill}
                  variant="success"
                  size="sm"
                  icon={<Check className="w-3 h-3" />}
                >
                  {skill}
                </Badge>
              ))}
              {matchResult.missingSkills
                .slice(0, Math.max(0, 5 - matchResult.matchedSkills.length))
                .map((skill) => (
                  <Badge key={skill} variant="neutral" size="sm">
                    {skill}
                  </Badge>
                ))}
              {job.requiredSkills.length > 5 && (
                <Badge variant="outline" size="sm">
                  +{job.requiredSkills.length - 5} more
                </Badge>
              )}
            </div>
          </div>

          {/* Short Description */}
          <p className="text-sm text-text-secondary line-clamp-4 leading-relaxed flex-1">
            {job.description}
          </p>

          {/* Footer: Attribution, Expand trigger, Apply link */}
          <div className="mt-auto pt-3 border-t border-border flex items-center justify-between gap-2 text-xs">
            <span className="text-text-muted">via {sourceLabel}</span>

            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(true);
              }}
              icon={<ChevronUp className="w-3.5 h-3.5" />}
              className="h-7 px-2.5 text-xs"
            >
              Details
            </Button>

            {job.applyUrl ? (
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-indigo-400 hover:underline font-medium"
              >
                Apply <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span className="w-10" />
            )}
          </div>
        </div>

        {/* Expanded Details Modal Inside Card */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.05 }
                  : { type: 'spring', damping: 26, stiffness: 300 }
              }
              className="absolute inset-0 z-50 bg-background flex flex-col h-full w-full"
              role="dialog"
              aria-label={`${job.title} details`}
            >
              <div className="flex justify-between items-center px-5 py-3.5 border-b border-border bg-surface shrink-0">
                <h3 className="font-bold text-text-primary text-sm">
                  Job Details & Fit Breakdown
                </h3>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded(false);
                  }}
                  aria-label="Close job details"
                  className="rounded-full w-8 h-8 px-0"
                  icon={<X className="w-4 h-4" />}
                />
              </div>

              <div className="p-5 overflow-y-auto flex-1 space-y-5 text-sm">
                <div>
                  <h2 className="text-lg font-bold text-text-primary">
                    {job.title}
                  </h2>
                  <p className="text-indigo-400 font-medium text-xs mt-0.5">
                    {job.company} • {job.location} ({job.workMode})
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-text-muted">
                    <span>Source: {sourceLabel}</span>
                    {job.applyUrl && (
                      <Button
                        href={job.applyUrl}
                        target="_blank"
                        variant="primary"
                        size="sm"
                        iconRight={<ExternalLink className="w-3.5 h-3.5" />}
                        className="h-8 text-xs"
                      >
                        Apply on Original Site
                      </Button>
                    )}
                  </div>
                </div>

                {/* Match Breakdown */}
                <div className="p-4 rounded-2xl bg-surface border border-border space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Match Breakdown
                    </span>
                    <Badge
                      variant={score >= 75 ? 'success' : 'warning'}
                      size="sm"
                    >
                      {score}% Overall
                    </Badge>
                  </div>
                  <ProgressBar
                    label="Skills (45)"
                    value={matchResult.breakdown.skills}
                    max={45}
                    showValue
                    variant="primary"
                  />
                  <ProgressBar
                    label="Experience (20)"
                    value={matchResult.breakdown.experience}
                    max={20}
                    showValue
                    variant="success"
                  />
                  <ProgressBar
                    label="Role Fit (15)"
                    value={matchResult.breakdown.roleFit ?? 0}
                    max={15}
                    showValue
                    variant="primary"
                  />
                  <ProgressBar
                    label="Location & Mode (10)"
                    value={
                      matchResult.breakdown.workMode +
                      matchResult.breakdown.location
                    }
                    max={10}
                    showValue
                    variant="warning"
                  />
                  <ProgressBar
                    label="Salary (10)"
                    value={matchResult.breakdown.salary}
                    max={10}
                    showValue
                    variant="success"
                  />
                </div>

                {/* Matched vs Missing Skills */}
                <div className="space-y-3">
                  <div>
                    <h4 className="font-semibold text-text-muted uppercase tracking-wider mb-2 text-xs">
                      Matched Skills
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {matchResult.matchedSkills.length > 0 ? (
                        matchResult.matchedSkills.map((s) => (
                          <Badge key={s} variant="success" size="sm">
                            ✓ {s}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-text-muted">
                          No direct skill overlap yet
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-text-muted uppercase tracking-wider mb-2 text-xs">
                      Missing Skills
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {matchResult.missingSkills.length > 0 ? (
                        matchResult.missingSkills.map((s) => (
                          <Badge key={s} variant="warning" size="sm">
                            {s}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-emerald-400">
                          All required skills covered!
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-text-muted uppercase tracking-wider mb-2 text-xs">
                    Description
                  </h4>
                  <p className="text-text-secondary leading-relaxed whitespace-pre-line">
                    {job.description}
                  </p>
                </div>

                {job.responsibilities && job.responsibilities.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-text-muted uppercase tracking-wider mb-2 text-xs">
                      Responsibilities
                    </h4>
                    <ul className="list-disc pl-5 space-y-1.5 text-text-secondary">
                      {job.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {job.requirements && job.requirements.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-text-muted uppercase tracking-wider mb-2 text-xs">
                      Requirements
                    </h4>
                    <ul className="list-disc pl-5 space-y-1.5 text-text-secondary">
                      {job.requirements.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
});
