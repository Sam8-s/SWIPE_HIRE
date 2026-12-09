import { describe, expect, it } from 'vitest';
import {
  generateDeterministicCopilotReply,
  generateFallbackRoadmapSteps,
  sanitizeProfileForCopilot,
} from '../copilot/fallback';
import { getJobs, getProfile } from '../mockData';
import { calculateMatchScore } from '../matchScore';

describe('copilot fallback & sanitization', () => {
  it('strips email, resumeUrl, resumeFileName, and links when sanitizing profile', () => {
    const profile = {
      ...getProfile(),
      email: 'private@secret.test',
      resumeUrl: 'https://example.com/private-resume.pdf',
      resumeFileName: 'secret_cv.pdf',
      links: { github: 'https://github.com/secret' },
    };

    const sanitized = sanitizeProfileForCopilot(profile) as Record<
      string,
      unknown
    >;
    expect(sanitized.email).toBeUndefined();
    expect(sanitized.resumeUrl).toBeUndefined();
    expect(sanitized.resumeFileName).toBeUndefined();
    expect(sanitized.links).toBeUndefined();
    expect(sanitized.name).toBe(profile.name);
  });

  it('produces context-aware fallback replies for match analysis and cover letters', () => {
    const profile = getProfile();
    const job = getJobs()[0];
    const matchResult = calculateMatchScore(profile, job);

    const ctx = {
      page: '/swipe',
      profile: sanitizeProfileForCopilot(profile),
      activeJob: {
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        workMode: job.workMode,
        experienceLevel: job.experienceLevel,
        requiredSkills: job.requiredSkills,
        descriptionSnippet: job.description,
      },
      matchResult,
      roadmapSummary: { total: 4, done: 1, inProgress: 1, nextSteps: [] },
    };

    const matchReply = generateDeterministicCopilotReply(
      'Why is this a good match?',
      ctx
    );
    expect(matchReply).toContain(job.company);
    expect(matchReply).toContain(`${matchResult.total}%`);

    const coverLetter = generateDeterministicCopilotReply(
      'Draft a cover letter for this role',
      ctx
    );
    expect(coverLetter).toContain('Cover Letter Draft');
    expect(coverLetter).toContain(job.title);
  });

  it('generates fallback roadmap steps from missing skills', () => {
    const profile = getProfile();
    const job = getJobs()[0];
    const matchResult = calculateMatchScore(profile, job);
    const steps = generateFallbackRoadmapSteps({
      page: '/dashboard',
      profile: sanitizeProfileForCopilot(profile),
      activeJob: null,
      matchResult,
      roadmapSummary: { total: 2, done: 0, inProgress: 0, nextSteps: [] },
    });

    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps[0].status).toBe('in-progress');
  });
});
