import {
  CopilotMessage,
  Job,
  Match,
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
  getJobById as getMockJobById,
  getJobs as getMockJobs,
  getMatches as getMockMatches,
  getProfile as getMockProfile,
  getReadiness as getMockReadiness,
  getRoadmap as getMockRoadmap,
  getSavedJobs as getMockSavedJobs,
} from '@/lib/mockData';
import { calculateMatchScore } from '@/lib/matchScore';
import type { DataService, GetJobsOptions } from './types';

const MOCK_STATE_KEY = 'swipehire_app_state_v1';
const MOCK_COPILOT_KEY = 'swipehire_copilot_messages_v1';

interface LocalMockStore {
  profile: UserProfile;
  swipes: SwipeRecord[];
  savedJobs: SavedJob[];
  matches: Match[];
  roadmap: RoadmapStep[];
  readiness: ReadinessReport;
}

function createDefaultStore(): LocalMockStore {
  return {
    profile: getMockProfile(),
    swipes: [],
    savedJobs: getMockSavedJobs(),
    matches: getMockMatches(),
    roadmap: getMockRoadmap(),
    readiness: getMockReadiness(),
  };
}

function loadStore(): LocalMockStore {
  if (typeof window === 'undefined') return createDefaultStore();
  try {
    const raw = window.localStorage.getItem(MOCK_STATE_KEY);
    if (!raw) return createDefaultStore();
    const parsed = JSON.parse(raw) as Partial<LocalMockStore>;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.swipes)) {
      window.localStorage.removeItem(MOCK_STATE_KEY);
      return createDefaultStore();
    }
    return {
      profile: parsed.profile,
      swipes: parsed.swipes ?? [],
      savedJobs: Array.isArray(parsed.savedJobs)
        ? parsed.savedJobs
        : getMockSavedJobs(),
      matches: Array.isArray(parsed.matches)
        ? parsed.matches
        : getMockMatches(),
      roadmap: Array.isArray(parsed.roadmap)
        ? parsed.roadmap
        : getMockRoadmap(),
      readiness: parsed.readiness ?? getMockReadiness(),
    };
  } catch {
    return createDefaultStore();
  }
}

function saveStore(store: LocalMockStore) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_STATE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export class MockDataService implements DataService {
  readonly mode = 'mock' as const;

  async getJobs(options?: GetJobsOptions): Promise<Job[]> {
    let jobs = getMockJobs();
    if (options?.excludeSwiped) {
      const store = loadStore();
      const swipedIds = new Set(store.swipes.map((s) => s.jobId));
      jobs = jobs.filter((j) => !swipedIds.has(j.id));
    }
    const offset = options?.offset ?? 0;
    const limit = options?.limit ?? jobs.length;
    return jobs.slice(offset, offset + limit);
  }

  async getJobById(id: string): Promise<Job | null> {
    return getMockJobById(id) ?? null;
  }

  async getProfile(): Promise<UserProfile | null> {
    return loadStore().profile;
  }

  async upsertProfile(profile: UserProfile): Promise<UserProfile> {
    const store = loadStore();
    store.profile = profile;
    saveStore(store);
    return profile;
  }

  async getSwipes(): Promise<SwipeRecord[]> {
    return loadStore().swipes;
  }

  async recordSwipe(
    job: Job,
    action: SwipeAction,
    explicitScore?: number
  ): Promise<void> {
    const store = loadStore();
    const timestamp = new Date().toISOString();
    store.swipes = [
      ...store.swipes.filter((s) => s.jobId !== job.id),
      { jobId: job.id, action, timestamp },
    ];

    if (action === 'like' && !store.matches.some((m) => m.job.id === job.id)) {
      const result = calculateMatchScore(store.profile, job);
      const score = explicitScore ?? result.total;
      store.matches = [
        {
          id: `match-${job.id}`,
          job,
          score,
          scoreBreakdown: result.breakdown,
          status: 'matched',
          matchedAt: timestamp,
        },
        ...store.matches,
      ];
    } else if (
      action === 'save' &&
      !store.savedJobs.some((s) => s.job.id === job.id)
    ) {
      store.savedJobs = [
        { id: `saved-${job.id}`, job, savedAt: timestamp },
        ...store.savedJobs,
      ];
    }

    saveStore(store);
  }

  async undoLastSwipe(): Promise<SwipeRecord | null> {
    const store = loadStore();
    if (store.swipes.length === 0) return null;
    const removed = store.swipes[store.swipes.length - 1];
    store.swipes = store.swipes.slice(0, -1);
    if (removed.action === 'like') {
      store.matches = store.matches.filter((m) => m.job.id !== removed.jobId);
    } else if (removed.action === 'save') {
      store.savedJobs = store.savedJobs.filter(
        (s) => s.job.id !== removed.jobId
      );
    }
    saveStore(store);
    return removed;
  }

  async resetSwipes(): Promise<void> {
    const store = loadStore();
    store.swipes = [];
    saveStore(store);
  }

  async getMatches(): Promise<Match[]> {
    return loadStore().matches;
  }

  async updateMatchStatus(matchId: string, status: MatchStatus): Promise<void> {
    const store = loadStore();
    store.matches = store.matches.map((m) =>
      m.id === matchId
        ? { ...m, status, updatedAt: new Date().toISOString() }
        : m
    );
    saveStore(store);
  }

  async removeMatch(matchId: string): Promise<void> {
    const store = loadStore();
    store.matches = store.matches.filter((m) => m.id !== matchId);
    saveStore(store);
  }

  async getSavedJobs(): Promise<SavedJob[]> {
    return loadStore().savedJobs;
  }

  async removeSavedJob(jobId: string): Promise<void> {
    const store = loadStore();
    store.savedJobs = store.savedJobs.filter((s) => s.job.id !== jobId);
    saveStore(store);
  }

  async moveSavedToMatches(jobId: string, score?: number): Promise<void> {
    const store = loadStore();
    const target = store.savedJobs.find((s) => s.job.id === jobId);
    if (!target) return;
    if (!store.matches.some((m) => m.job.id === jobId)) {
      const result = calculateMatchScore(store.profile, target.job);
      store.matches = [
        {
          id: `match-${jobId}`,
          job: target.job,
          score: score ?? result.total,
          scoreBreakdown: result.breakdown,
          status: 'matched',
          matchedAt: new Date().toISOString(),
        },
        ...store.matches,
      ];
    }
    store.savedJobs = store.savedJobs.filter((s) => s.job.id !== jobId);
    saveStore(store);
  }

  async getRoadmap(): Promise<RoadmapStep[]> {
    return loadStore().roadmap;
  }

  async toggleRoadmapStep(
    stepId: string,
    nextStatus?: RoadmapStepStatus
  ): Promise<RoadmapStep[]> {
    const store = loadStore();
    store.roadmap = store.roadmap.map((step) => {
      if (step.id !== stepId) return step;
      return {
        ...step,
        status: nextStatus ?? (step.status === 'done' ? 'todo' : 'done'),
      };
    });
    saveStore(store);
    return store.roadmap;
  }

  async replaceRoadmap(steps: RoadmapStep[]): Promise<RoadmapStep[]> {
    const store = loadStore();
    store.roadmap = steps;
    saveStore(store);
    return store.roadmap;
  }

  async updateRoadmapStepProof(
    stepId: string,
    proof: ProofOfSkill
  ): Promise<void> {
    const store = loadStore();
    store.roadmap = store.roadmap.map((step) =>
      step.id === stepId ? { ...step, proof } : step
    );
    saveStore(store);
  }

  async getReadiness(): Promise<ReadinessReport> {
    return loadStore().readiness;
  }

  async getCopilotMessages(): Promise<CopilotMessage[]> {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(MOCK_COPILOT_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as CopilotMessage[]) : [];
    } catch {
      return [];
    }
  }

  async saveCopilotMessage(
    message: Omit<CopilotMessage, 'id' | 'createdAt'>
  ): Promise<CopilotMessage> {
    const existing = await this.getCopilotMessages();
    const full: CopilotMessage = {
      ...message,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          MOCK_COPILOT_KEY,
          JSON.stringify([...existing, full])
        );
      } catch {
        // ignore
      }
    }
    return full;
  }

  async clearCopilotMessages(): Promise<void> {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(MOCK_COPILOT_KEY);
      } catch {
        // ignore
      }
    }
  }

  async signOut(): Promise<void> {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem('swipehire_mock_session');
      } catch {
        // ignore
      }
    }
  }
}
