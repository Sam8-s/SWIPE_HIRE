import { describe, expect, it } from 'vitest';
import {
  calculateProfileCompleteness,
  computeReadinessReport,
  generateRoadmapFromGaps,
} from '../readiness';
import { getJobs, getProfile, getRoadmap } from '../mockData';

describe('readiness helpers', () => {
  it('calculates higher completeness for a populated profile than an empty one', () => {
    const rich = getProfile();
    const empty = {
      ...rich,
      name: '',
      headline: '',
      bio: '',
      location: '',
      skills: [],
      education: [],
      experience: [],
      targetRoles: [],
      links: {},
      yearsExperience: 0,
    };

    expect(calculateProfileCompleteness(rich)).toBeGreaterThan(75);
    expect(calculateProfileCompleteness(empty)).toBeLessThan(15);
  });

  it('raises overall readiness when roadmap steps are completed', () => {
    const profile = getProfile();
    const jobs = getJobs().slice(0, 5);
    const roadmap = getRoadmap();

    const before = computeReadinessReport(profile, jobs, roadmap);
    const allDone = roadmap.map((step) => ({ ...step, status: 'done' as const }));
    const after = computeReadinessReport(profile, jobs, allDone);

    expect(after.overallScore).toBeGreaterThan(before.overallScore);
  });

  it('generates roadmap steps from skill gaps while keeping completed steps', () => {
    const profile = getProfile();
    const jobs = getJobs().slice(0, 6);
    const roadmap = getRoadmap();
    const report = computeReadinessReport(profile, jobs, roadmap);

    const nextSteps = generateRoadmapFromGaps(report.gaps, roadmap);
    const doneCount = roadmap.filter((s) => s.status === 'done').length;

    expect(nextSteps.length).toBeGreaterThan(doneCount);
    expect(nextSteps.filter((s) => s.status === 'done').length).toBe(doneCount);
  });
});
