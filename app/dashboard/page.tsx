"use client";

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { ProofOfSkill, RoadmapStepStatus } from '@/types';
import { useAppState } from '@/lib/store/AppStateContext';
import {
  computeReadinessReport,
  generateRoadmapFromGaps,
} from '@/lib/readiness';
import { RoadmapTimeline } from '@/components/dashboard/RoadmapTimeline';
import { Badge, Button, Card, ProgressBar, Skeleton } from '@/components/ui';

const SkillGapChart = dynamic(
  () =>
    import('@/components/dashboard/SkillGapChart').then(
      (m) => m.SkillGapChart
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-52 w-full" />,
  }
);

export default function DashboardPage() {
  const {
    profile,
    jobs,
    matches,
    savedJobs,
    roadmap,
    toggleRoadmapStep,
    replaceRoadmap,
    updateRoadmapStepProof,
  } = useAppState();

  const targetJobs = useMemo(() => {
    const likedAndSaved = [
      ...matches.map((m) => m.job),
      ...savedJobs.map((s) => s.job),
    ];
    return likedAndSaved.length > 0 ? likedAndSaved : jobs.slice(0, 8);
  }, [matches, savedJobs, jobs]);

  const report = useMemo(
    () => computeReadinessReport(profile, targetJobs, roadmap),
    [profile, targetJobs, roadmap]
  );

  const nextBestAction = useMemo(() => {
    const inProgress = roadmap.find((s) => s.status === 'in-progress');
    if (inProgress) {
      return {
        title: inProgress.title,
        reason: `Currently in progress (~${inProgress.estimatedWeeks}w). Completing this step boosts your readiness score.`,
        ctaLabel: 'Mark Step Done',
        onClick: () => {
          void toggleRoadmapStep(inProgress.id, 'done');
          toast.success('Step marked done!');
        },
      };
    }

    if (report.categoryScores.profileCompleteness < 80) {
      return {
        title: 'Complete Your Profile Details',
        reason: `Your profile is ${report.categoryScores.profileCompleteness}% complete. Adding skills, experience, and resume boosts matches.`,
        ctaLabel: 'Edit Profile',
        href: '/profile',
      };
    }

    const firstTodo = roadmap.find((s) => s.status === 'todo');
    if (firstTodo) {
      return {
        title: firstTodo.title,
        reason: `Targets ${firstTodo.relatedSkill || 'a key gap'} across your saved and matched roles.`,
        ctaLabel: 'Start This Step',
        onClick: () => {
          void toggleRoadmapStep(firstTodo.id, 'in-progress');
          toast.success('Step moved to In Progress!');
        },
      };
    }

    return {
      title: 'Explore High-Fit Jobs',
      reason: 'All current roadmap steps are complete! Swipe on new roles to test your updated readiness.',
      ctaLabel: 'Go to Job Swipe',
      href: '/swipe',
    };
  }, [roadmap, report.categoryScores.profileCompleteness, toggleRoadmapStep]);

  const handleStatusChange = (id: string, nextStatus: RoadmapStepStatus) => {
    void toggleRoadmapStep(id, nextStatus);
    if (nextStatus === 'done') {
      toast.success('Step completed! Readiness score updated.');
    } else if (nextStatus === 'in-progress') {
      toast('Step marked In Progress');
    } else {
      toast('Step reset to To Do');
    }
  };

  const handleSaveProof = (id: string, proof: ProofOfSkill) => {
    void updateRoadmapStepProof(id, proof);
    toast.success('Proof of skill saved!');
  };

  const handleGenerateRoadmap = async () => {
    const generated = generateRoadmapFromGaps(report.gaps, roadmap);
    await replaceRoadmap(generated);
    toast.success('Roadmap updated from your current skill gaps!');
  };

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (report.overallScore / 100) * circumference;

  return (
    <main className="min-h-screen bg-background text-foreground p-6 pb-24 md:p-10 md:pl-72">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-text-primary tracking-tight">
              Career Readiness
            </h1>
            <p className="text-sm text-text-muted">
              Target: {profile.targetRoles[0] ?? 'Software Engineer'} · Derived
              from {targetJobs.length} target role
              {targetJobs.length === 1 ? '' : 's'}
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={<Wand2 className="w-4 h-4 text-indigo-400" />}
            onClick={() => void handleGenerateRoadmap()}
          >
            Generate Roadmap from Gaps
          </Button>
        </div>

        {/* Top Row: Overall Readiness Ring + Category Scores + Next Best Action */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Overall Ring Card */}
          <Card elevated className="p-6 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Target className="w-5 h-5 text-indigo-400" />
                <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                  Overall Readiness
                </h2>
              </div>
              <p className="text-4xl font-extrabold text-text-primary mb-2">
                {report.overallScore}%
              </p>
              <p className="text-xs text-text-muted leading-relaxed">
                Complete roadmap steps and update your profile to boost your
                hireability.
              </p>
            </div>

            <div className="relative flex items-center justify-center w-28 h-28 shrink-0">
              <svg className="transform -rotate-90 w-28 h-28" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="9"
                  fill="transparent"
                  className="text-surface-elevated"
                />
                <motion.circle
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  cx="56"
                  cy="56"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="9"
                  fill="transparent"
                  strokeDasharray={circumference}
                  className="text-primary"
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-lg font-bold text-text-primary">
                  {report.overallScore}%
                </span>
              </div>
            </div>
          </Card>

          {/* Category Scores Card */}
          <Card elevated className="p-6 space-y-3">
            <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider">
              Category Breakdown
            </h2>
            <ProgressBar
              label="Skills Match"
              value={report.categoryScores.skills}
              showValue
              variant="primary"
            />
            <ProgressBar
              label="Experience"
              value={report.categoryScores.experience}
              showValue
              variant="success"
            />
            <ProgressBar
              label="Profile Completeness"
              value={report.categoryScores.profileCompleteness}
              showValue
              variant="primary"
            />
            <ProgressBar
              label="Resume Strength"
              value={report.categoryScores.resumeStrength}
              showValue
              variant="warning"
            />
            <ProgressBar
              label="Interview Readiness"
              value={report.categoryScores.interviewReadiness}
              showValue
              variant="success"
            />
          </Card>

          {/* Next Best Action Card */}
          <Card
            elevated
            className="p-6 flex flex-col justify-between border-indigo-500/30 bg-indigo-500/5"
          >
            <div>
              <Badge
                variant="skill"
                size="sm"
                icon={<Sparkles className="w-3 h-3" />}
                className="mb-3"
              >
                Next Best Action
              </Badge>
              <h3 className="text-lg font-bold text-text-primary mb-2">
                {nextBestAction.title}
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                {nextBestAction.reason}
              </p>
            </div>

            <div className="mt-5">
              {nextBestAction.href ? (
                <Button
                  href={nextBestAction.href}
                  variant="primary"
                  size="sm"
                  fullWidth
                  iconRight={<ArrowRight className="w-4 h-4" />}
                >
                  {nextBestAction.ctaLabel}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  fullWidth
                  onClick={nextBestAction.onClick}
                  iconRight={<ArrowRight className="w-4 h-4" />}
                >
                  {nextBestAction.ctaLabel}
                </Button>
              )}
            </div>
          </Card>
        </div>

        {/* Middle Row: Strengths, Gaps, and SVG Skill Gap Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Strengths & Gaps */}
          <Card className="p-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-text-primary uppercase tracking-wider">
                  Your Strengths
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {report.strengths.length > 0 ? (
                  report.strengths.map((skill) => (
                    <Badge key={skill} variant="success" size="md">
                      ✓ {skill}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-text-muted">
                    Add skills in your profile to highlight strengths.
                  </p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-bold text-text-primary uppercase tracking-wider">
                  Top Skill Gaps
                </h2>
              </div>
              {report.gaps.length > 0 ? (
                <div className="space-y-2">
                  {report.gaps.slice(0, 5).map((gap) => (
                    <div
                      key={gap.skill}
                      className="flex items-center justify-between text-xs bg-surface/80 border border-border rounded-xl px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold text-text-primary">
                          {gap.skill}
                        </span>
                        <span className="text-text-muted ml-2">
                          ({gap.relatedJobs.join(', ')})
                        </span>
                      </div>
                      <Badge variant="warning" size="sm">
                        {gap.frequency} role{gap.frequency === 1 ? '' : 's'}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-400">
                  No major skill gaps detected across your target roles!
                </p>
              )}
            </div>
          </Card>

          {/* Lightweight SVG Skill Gap Chart */}
          <Card className="p-6 flex flex-col">
            <h2 className="text-sm font-bold text-text-primary uppercase tracking-wider mb-1">
              Missing Skill Demand Chart
            </h2>
            <p className="text-xs text-text-muted mb-4">
              Most frequently requested missing skills across your liked &amp;
              saved jobs
            </p>

            <SkillGapChart gaps={report.gaps} />
          </Card>
        </div>

        {/* Bottom: Roadmap Timeline */}
        <section aria-label="Learning Roadmap">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-text-primary">
              Action Roadmap
            </h2>
            <span className="text-xs text-text-muted">
              Click status icons or dropdowns to update progress
            </span>
          </div>

          <RoadmapTimeline
            items={roadmap}
            onStatusChange={handleStatusChange}
            onSaveProof={handleSaveProof}
          />
        </section>
      </div>
    </main>
  );
}
