import { describe, expect, it, beforeEach } from 'vitest';
import {
  getDemoProfiles,
  getJobById,
  getJobs,
  getMatches,
  getProfile,
  getReadiness,
  getRoadmap,
  getSavedJobs,
} from '../mockData';
import { MockDataService } from '../data/mockService';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('mockData getters & MockDataService', () => {
  beforeEach(() => {
    const mockStorage = createMemoryStorage();
    (globalThis as unknown as { window: { localStorage: ReturnType<typeof createMemoryStorage> } }).window = {
      localStorage: mockStorage,
    };
  });

  it('provides >= 30 jobs, 3 demo profiles, matches, saved jobs, readiness, and 8-12 roadmap steps', () => {
    const jobs = getJobs();
    expect(jobs.length).toBeGreaterThanOrEqual(30);
    expect(getJobById(jobs[0].id)?.title).toBe(jobs[0].title);
    expect(getDemoProfiles().length).toBe(3);
    expect(getProfile('usr_002').name).toBe('Aarav Sharma');
    expect(getMatches().length).toBeGreaterThanOrEqual(2);
    expect(getSavedJobs().length).toBeGreaterThanOrEqual(2);
    expect(getReadiness().overallScore).toBeGreaterThan(0);
    const roadmap = getRoadmap();
    expect(roadmap.length).toBeGreaterThanOrEqual(8);
    expect(roadmap.length).toBeLessThanOrEqual(12);
  });

  it('recovers safely from corrupted localStorage without throwing', async () => {
    window.localStorage.setItem('swipehire_app_state_v1', '{not-valid-json');
    const service = new MockDataService();
    const profile = await service.getProfile();
    expect(profile?.name).toBe('Samyuktha');
    const jobs = await service.getJobs();
    expect(jobs.length).toBeGreaterThanOrEqual(30);
  });

  it('records swipes, creates matches/saved jobs, and supports undo', async () => {
    const service = new MockDataService();
    const jobs = await service.getJobs();
    const targetJob = jobs[10];

    await service.recordSwipe(targetJob, 'like', 88);
    let matches = await service.getMatches();
    expect(matches.some((m) => m.job.id === targetJob.id)).toBe(true);

    const undone = await service.undoLastSwipe();
    expect(undone?.jobId).toBe(targetJob.id);
    matches = await service.getMatches();
    expect(matches.some((m) => m.job.id === targetJob.id)).toBe(false);

    await service.recordSwipe(targetJob, 'save');
    const saved = await service.getSavedJobs();
    expect(saved.some((s) => s.job.id === targetJob.id)).toBe(true);
  });
});
