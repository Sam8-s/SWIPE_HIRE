"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Job,
  Match,
  MatchScoreBreakdown,
  MatchScoreResult,
  MatchStatus,
  ProofOfSkill,
  ReadinessReport,
  RoadmapStep,
  RoadmapStepStatus,
  SavedJob,
  SwipeAction,
  SwipeRecord,
  UserProfile,
} from '@/types';
import {
  getJobs as getMockJobs,
  getMatches as getMockMatches,
  getProfile as getMockProfile,
  getReadiness as getMockReadiness,
  getRoadmap as getMockRoadmap,
  getSavedJobs as getMockSavedJobs,
} from '@/lib/mockData';
import { calculateMatchScore } from '@/lib/matchScore';
import { DataMode, getDataMode, getDataService } from '@/lib/data';

interface AppState {
  jobs: Job[];
  profile: UserProfile;
  swipes: SwipeRecord[];
  savedJobs: SavedJob[];
  matches: Match[];
  roadmap: RoadmapStep[];
  readiness: ReadinessReport;
}

export interface ActiveJobContext {
  job: Job;
  matchResult: MatchScoreResult;
}

interface AppStateContextValue extends AppState {
  dataMode: DataMode;
  isHydrated: boolean;
  activeJobContext: ActiveJobContext | null;
  setActiveJobContext: (ctx: ActiveJobContext | null) => void;
  refreshState: () => Promise<void>;
  updateProfile: (next: UserProfile) => Promise<void>;
  recordSwipe: (
    job: Job,
    action: SwipeAction,
    score?: number,
    breakdown?: MatchScoreBreakdown
  ) => Promise<void>;
  undoLastSwipe: () => Promise<SwipeRecord | null>;
  resetSwipes: () => Promise<void>;
  updateMatchStatus: (matchId: string, status: MatchStatus) => Promise<void>;
  removeMatch: (matchId: string) => Promise<void>;
  removeSavedJob: (jobId: string) => Promise<void>;
  moveSavedToMatches: (jobId: string, score?: number) => Promise<void>;
  toggleRoadmapStep: (
    stepId: string,
    nextStatus?: RoadmapStepStatus
  ) => Promise<void>;
  replaceRoadmap: (steps: RoadmapStep[]) => Promise<void>;
  updateRoadmapStepProof: (
    stepId: string,
    proof: ProofOfSkill
  ) => Promise<void>;
  switchDemoProfile: (profileId: string) => Promise<void>;
  signOut: () => Promise<void>;
}

function createInitialState(): AppState {
  return {
    jobs: getMockJobs(),
    profile: getMockProfile(),
    swipes: [],
    savedJobs: getMockSavedJobs(),
    matches: getMockMatches(),
    roadmap: getMockRoadmap(),
    readiness: getMockReadiness(),
  };
}

const AppStateContext = createContext<AppStateContextValue | undefined>(
  undefined
);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeJobContext, setActiveJobContext] =
    useState<ActiveJobContext | null>(null);
  const dataMode = getDataMode();

  const refreshState = useCallback(async () => {
    const service = getDataService();
    try {
      const [jobs, profile, swipes, matches, savedJobs, roadmap, readiness] =
        await Promise.all([
          service.getJobs({ limit: 50 }),
          service.getProfile(),
          service.getSwipes(),
          service.getMatches(),
          service.getSavedJobs(),
          service.getRoadmap(),
          service.getReadiness(),
        ]);

      setState({
        jobs: jobs.length > 0 ? jobs : getMockJobs(),
        profile: profile ?? getMockProfile(),
        swipes,
        matches,
        savedJobs,
        roadmap,
        readiness,
      });
    } catch {
      // Keep safe seed fallback if service call fails
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const updateProfile = useCallback(async (next: UserProfile) => {
    setState((prev) => ({ ...prev, profile: next }));
    const service = getDataService();
    const saved = await service.upsertProfile(next);
    const refreshedJobs = await service.getJobs({ limit: 50, excludeSwiped: true });
    setState((prev) => ({
      ...prev,
      profile: saved,
      jobs: refreshedJobs.length > 0 ? refreshedJobs : prev.jobs,
    }));
  }, []);

  const recordSwipe = useCallback(
    async (
      job: Job,
      action: SwipeAction,
      explicitScore?: number,
      breakdown?: MatchScoreBreakdown
    ) => {
      const timestamp = new Date().toISOString();
      setState((prev) => {
        const nextSwipes: SwipeRecord[] = [
          ...prev.swipes.filter((s) => s.jobId !== job.id),
          { jobId: job.id, action, timestamp },
        ];

        let nextMatches = prev.matches;
        let nextSaved = prev.savedJobs;

        if (
          action === 'like' &&
          !prev.matches.some((m) => m.job.id === job.id)
        ) {
          const result = calculateMatchScore(prev.profile, job);
          const score = explicitScore ?? result.total;
          nextMatches = [
            {
              id: `match-${job.id}`,
              job,
              score,
              scoreBreakdown: breakdown ?? result.breakdown,
              status: 'matched',
              matchedAt: timestamp,
            },
            ...prev.matches,
          ];
        } else if (
          action === 'save' &&
          !prev.savedJobs.some((s) => s.job.id === job.id)
        ) {
          nextSaved = [
            { id: `saved-${job.id}`, job, savedAt: timestamp },
            ...prev.savedJobs,
          ];
        }

        return {
          ...prev,
          swipes: nextSwipes,
          matches: nextMatches,
          savedJobs: nextSaved,
        };
      });

      await getDataService().recordSwipe(job, action, explicitScore, breakdown);
    },
    []
  );

  const undoLastSwipe = useCallback(async (): Promise<SwipeRecord | null> => {
    const removed = await getDataService().undoLastSwipe();
    if (!removed) return null;
    setState((prev) => ({
      ...prev,
      swipes: prev.swipes.filter((s) => s.jobId !== removed.jobId),
      matches:
        removed.action === 'like'
          ? prev.matches.filter((m) => m.job.id !== removed.jobId)
          : prev.matches,
      savedJobs:
        removed.action === 'save'
          ? prev.savedJobs.filter((s) => s.job.id !== removed.jobId)
          : prev.savedJobs,
    }));
    return removed;
  }, []);

  const resetSwipes = useCallback(async () => {
    setState((prev) => ({ ...prev, swipes: [] }));
    await getDataService().resetSwipes();
  }, []);

  const updateMatchStatus = useCallback(
    async (matchId: string, status: MatchStatus) => {
      setState((prev) => ({
        ...prev,
        matches: prev.matches.map((m) =>
          m.id === matchId
            ? { ...m, status, updatedAt: new Date().toISOString() }
            : m
        ),
      }));
      await getDataService().updateMatchStatus(matchId, status);
    },
    []
  );

  const removeMatch = useCallback(async (matchId: string) => {
    setState((prev) => ({
      ...prev,
      matches: prev.matches.filter((m) => m.id !== matchId),
    }));
    await getDataService().removeMatch(matchId);
  }, []);

  const removeSavedJob = useCallback(async (jobId: string) => {
    setState((prev) => ({
      ...prev,
      savedJobs: prev.savedJobs.filter((s) => s.job.id !== jobId),
    }));
    await getDataService().removeSavedJob(jobId);
  }, []);

  const moveSavedToMatches = useCallback(
    async (jobId: string, explicitScore?: number) => {
      setState((prev) => {
        const saved = prev.savedJobs.find((s) => s.job.id === jobId);
        if (!saved) return prev;
        const alreadyMatched = prev.matches.some((m) => m.job.id === jobId);
        const result = calculateMatchScore(prev.profile, saved.job);
        const score = explicitScore ?? result.total;
        const nextMatches = alreadyMatched
          ? prev.matches
          : [
              {
                id: `match-${jobId}`,
                job: saved.job,
                score,
                scoreBreakdown: result.breakdown,
                status: 'matched' as const,
                matchedAt: new Date().toISOString(),
              },
              ...prev.matches,
            ];
        return {
          ...prev,
          savedJobs: prev.savedJobs.filter((s) => s.job.id !== jobId),
          matches: nextMatches,
        };
      });
      await getDataService().moveSavedToMatches(jobId, explicitScore);
    },
    []
  );

  const toggleRoadmapStep = useCallback(
    async (stepId: string, nextStatus?: RoadmapStepStatus) => {
      setState((prev) => ({
        ...prev,
        roadmap: prev.roadmap.map((step) =>
          step.id === stepId
            ? {
                ...step,
                status: nextStatus ?? (step.status === 'done' ? 'todo' : 'done'),
              }
            : step
        ),
      }));
      await getDataService().toggleRoadmapStep(stepId, nextStatus);
    },
    []
  );

  const replaceRoadmap = useCallback(async (steps: RoadmapStep[]) => {
    setState((prev) => ({ ...prev, roadmap: steps }));
    const saved = await getDataService().replaceRoadmap(steps);
    setState((prev) => ({ ...prev, roadmap: saved }));
  }, []);

  const updateRoadmapStepProof = useCallback(
    async (stepId: string, proof: ProofOfSkill) => {
      setState((prev) => ({
        ...prev,
        roadmap: prev.roadmap.map((step) =>
          step.id === stepId ? { ...step, proof } : step
        ),
      }));
      await getDataService().updateRoadmapStepProof(stepId, proof);
    },
    []
  );

  const switchDemoProfile = useCallback(async (profileId: string) => {
    const next = getMockProfile(profileId);
    setState((prev) => ({ ...prev, profile: next }));
    await getDataService().upsertProfile(next);
  }, []);

  const signOut = useCallback(async () => {
    await getDataService().signOut();
    setState(createInitialState());
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      ...state,
      dataMode,
      isHydrated,
      activeJobContext,
      setActiveJobContext,
      refreshState,
      updateProfile,
      recordSwipe,
      undoLastSwipe,
      resetSwipes,
      updateMatchStatus,
      removeMatch,
      removeSavedJob,
      moveSavedToMatches,
      toggleRoadmapStep,
      replaceRoadmap,
      updateRoadmapStepProof,
      switchDemoProfile,
      signOut,
    }),
    [
      state,
      dataMode,
      isHydrated,
      activeJobContext,
      refreshState,
      updateProfile,
      recordSwipe,
      undoLastSwipe,
      resetSwipes,
      updateMatchStatus,
      removeMatch,
      removeSavedJob,
      moveSavedToMatches,
      toggleRoadmapStep,
      replaceRoadmap,
      updateRoadmapStepProof,
      switchDemoProfile,
      signOut,
    ]
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return ctx;
}
