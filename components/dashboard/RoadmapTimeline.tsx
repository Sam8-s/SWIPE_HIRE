"use client";

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ExternalLink,
  GitBranch,
  Globe,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { ProofOfSkill, RoadmapStep, RoadmapStepStatus } from '@/types';
import { Badge, Button, Card, ProgressBar } from '@/components/ui';

export interface RoadmapTimelineProps {
  items: RoadmapStep[];
  showProgressBar?: boolean;
  onStatusChange: (id: string, nextStatus: RoadmapStepStatus) => void;
  onSaveProof?: (id: string, proof: ProofOfSkill) => void;
}

export function RoadmapTimeline({
  items,
  showProgressBar = true,
  onStatusChange,
  onSaveProof,
}: RoadmapTimelineProps) {
  const [expandedFormId, setExpandedFormId] = useState<string | null>(null);
  const [proofDrafts, setProofDrafts] = useState<
    Record<string, { githubUrl: string; deployedUrl: string; certBadgeUrl: string }>
  >({});
  const prefersReducedMotion = useReducedMotion();

  const totalCount = items.length;
  const doneCount = items.filter((i) => i.status === 'done').length;

  const handleCycleStatus = (item: RoadmapStep) => {
    const nextStatus: RoadmapStepStatus =
      item.status === 'todo'
        ? 'in-progress'
        : item.status === 'in-progress'
          ? 'done'
          : 'todo';

    onStatusChange(item.id, nextStatus);

    if (nextStatus === 'done') {
      try {
        void confetti({
          particleCount: 80,
          spread: 65,
          origin: { y: 0.65 },
          colors: ['#4f46e5', '#10b981', '#8b5cf6'],
        });
      } catch {
        // ignore canvas errors
      }
      setExpandedFormId(item.id);
    } else if (expandedFormId === item.id) {
      setExpandedFormId(null);
    }
  };

  const getTypeConfig = (category: string) => {
    switch (category) {
      case 'project':
        return { label: 'Project', variant: 'skill' as const };
      case 'portfolio':
        return { label: 'Portfolio', variant: 'info' as const };
      case 'certification':
        return { label: 'Certification', variant: 'warning' as const };
      case 'interview':
        return { label: 'Interview', variant: 'neutral' as const };
      case 'skills':
      default:
        return { label: 'Skill', variant: 'success' as const };
    }
  };

  const openProofForm = (item: RoadmapStep) => {
    setProofDrafts((prev) => ({
      ...prev,
      [item.id]: prev[item.id] ?? {
        githubUrl: item.proof?.githubUrl ?? '',
        deployedUrl: item.proof?.deployedUrl ?? '',
        certBadgeUrl: item.proof?.certBadgeUrl ?? '',
      },
    }));
    setExpandedFormId((cur) => (cur === item.id ? null : item.id));
  };

  const handleProofSubmit = (item: RoadmapStep) => {
    const draft = proofDrafts[item.id] ?? {
      githubUrl: item.proof?.githubUrl ?? '',
      deployedUrl: item.proof?.deployedUrl ?? '',
      certBadgeUrl: item.proof?.certBadgeUrl ?? '',
    };
    onSaveProof?.(item.id, {
      itemId: item.id,
      githubUrl: draft.githubUrl.trim() || undefined,
      deployedUrl: draft.deployedUrl.trim() || undefined,
      certBadgeUrl: draft.certBadgeUrl.trim() || undefined,
      addedAt: new Date().toISOString(),
    });
    setExpandedFormId(null);
  };

  return (
    <div className="space-y-4">
      {showProgressBar && totalCount > 0 && (
        <ProgressBar
          value={doneCount}
          max={totalCount}
          label={`Roadmap Progress (${doneCount}/${totalCount} completed)`}
          showValue
          variant="success"
        />
      )}

      <div className="relative border-l-2 border-border ml-3 space-y-5 pb-2">
        <AnimatePresence>
          {items.map((item, index) => {
            const typeConfig = getTypeConfig(item.category);
            const isExpanded = expandedFormId === item.id;
            const isDone = item.status === 'done';
            const isInProgress = item.status === 'in-progress';
            const draft = proofDrafts[item.id] ?? {
              githubUrl: item.proof?.githubUrl ?? '',
              deployedUrl: item.proof?.deployedUrl ?? '',
              certBadgeUrl: item.proof?.certBadgeUrl ?? '',
            };

            return (
              <motion.div
                key={item.id}
                initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: prefersReducedMotion ? 0 : index * 0.04 }}
                className="relative pl-6"
              >
                {/* Status Icon Toggle */}
                <button
                  type="button"
                  onClick={() => handleCycleStatus(item)}
                  aria-label={`Cycle status for ${item.title} (currently ${item.status})`}
                  title="Click to cycle: To Do → In Progress → Done"
                  className="absolute -left-[11px] top-2 bg-background rounded-full transition-transform active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-500/20" />
                  ) : isInProgress ? (
                    <Clock className="w-5 h-5 text-amber-400" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-500 hover:text-indigo-400 transition-colors" />
                  )}
                </button>

                <Card
                  className={`p-4 transition-colors ${
                    isDone
                      ? 'border-emerald-500/35 bg-emerald-500/5'
                      : isInProgress
                        ? 'border-amber-500/35 bg-amber-500/5'
                        : ''
                  }`}
                >
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                    <h4
                      className={`text-sm font-bold leading-snug ${
                        isDone
                          ? 'text-text-secondary line-through'
                          : 'text-text-primary'
                      }`}
                    >
                      {item.title}
                    </h4>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant={typeConfig.variant} size="sm">
                        {typeConfig.label}
                      </Badge>
                      <Badge variant="outline" size="sm">
                        ~{item.estimatedWeeks}w
                      </Badge>
                    </div>
                  </div>

                  <p className="text-xs text-text-muted leading-relaxed mb-3">
                    {item.description}
                  </p>

                  {/* Skill + Resource Links + Status Control */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.relatedSkill && (
                        <Badge variant="neutral" size="sm">
                          {item.relatedSkill}
                        </Badge>
                      )}
                      {item.resources.map((res) => (
                        <a
                          key={res.url + res.label}
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:underline font-medium"
                        >
                          {res.label} <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Status for ${item.title}`}
                        value={item.status}
                        onChange={(e) =>
                          onStatusChange(
                            item.id,
                            e.target.value as RoadmapStepStatus
                          )
                        }
                        className="bg-background border border-border rounded-lg px-2 py-1 text-[11px] text-text-primary focus:outline-none focus:border-primary"
                      >
                        <option value="todo">To Do</option>
                        <option value="in-progress">In Progress</option>
                        <option value="done">Done</option>
                      </select>

                      {isDone && onSaveProof && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openProofForm(item)}
                          className="h-7 px-2 text-xs text-indigo-400"
                          icon={
                            isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )
                          }
                        >
                          {item.proof ? 'Proof' : 'Add Proof'}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Expandable Proof of Skill Form */}
                  <AnimatePresence>
                    {isExpanded && isDone && onSaveProof && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-4 mt-3 border-t border-border space-y-2.5">
                          {(item.category === 'project' ||
                            item.category === 'portfolio') && (
                            <>
                              <div className="relative">
                                <GitBranch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
                                <input
                                  type="url"
                                  placeholder="GitHub Repository URL"
                                  value={draft.githubUrl}
                                  onChange={(e) =>
                                    setProofDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: {
                                        ...draft,
                                        githubUrl: e.target.value,
                                      },
                                    }))
                                  }
                                  className="w-full bg-background border border-border rounded-lg py-2 pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:ring-1 focus:ring-primary outline-none"
                                />
                              </div>
                              <div className="relative">
                                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
                                <input
                                  type="url"
                                  placeholder="Live Deployment URL (Optional)"
                                  value={draft.deployedUrl}
                                  onChange={(e) =>
                                    setProofDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: {
                                        ...draft,
                                        deployedUrl: e.target.value,
                                      },
                                    }))
                                  }
                                  className="w-full bg-background border border-border rounded-lg py-2 pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:ring-1 focus:ring-primary outline-none"
                                />
                              </div>
                            </>
                          )}

                          {item.category !== 'project' &&
                            item.category !== 'portfolio' && (
                              <div className="relative">
                                <Award className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
                                <input
                                  type="url"
                                  placeholder="Credential, Repo, or Badge URL"
                                  value={draft.certBadgeUrl}
                                  onChange={(e) =>
                                    setProofDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: {
                                        ...draft,
                                        certBadgeUrl: e.target.value,
                                      },
                                    }))
                                  }
                                  className="w-full bg-background border border-border rounded-lg py-2 pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:ring-1 focus:ring-primary outline-none"
                                />
                              </div>
                            )}

                          <Button
                            size="sm"
                            variant="secondary"
                            fullWidth
                            onClick={() => handleProofSubmit(item)}
                          >
                            Save Proof Links
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
