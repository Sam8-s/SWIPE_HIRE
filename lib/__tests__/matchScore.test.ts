import { describe, expect, it } from 'vitest';
import {
  calculateMatchScore,
  MATCH_SCORE_WEIGHTS,
  normalizeSkill,
  sortJobsByScore,
} from '../matchScore';
import type { Job, UserProfile } from '../../types';

const baseProfile: UserProfile = {
  id: 'u1',
  name: 'Alex',
  email: 'alex@example.com',
  headline: 'Full Stack Engineer',
  bio: '',
  location: 'San Francisco, CA',
  education: [],
  experience: [
    {
      id: 'e1',
      company: 'Acme',
      title: 'Frontend Engineer',
      startDate: '2023-01',
    },
  ],
  yearsExperience: 2,
  skills: [
    { name: 'JavaScript', level: 'advanced' },
    { name: 'React', level: 'advanced' },
    { name: 'TypeScript', level: 'intermediate' },
    { name: 'Node.js', level: 'intermediate' },
  ],
  targetRoles: ['Full Stack Engineer'],
  preferredWorkMode: 'remote',
  expectedSalary: { min: 90000, max: 130000, currency: 'USD' },
  links: {},
};

const baseJob: Job = {
  id: 'j1',
  title: 'Full Stack Engineer',
  company: 'Vercel',
  location: 'San Francisco, CA',
  workMode: 'remote',
  employmentType: 'full-time',
  salaryMin: 100000,
  salaryMax: 130000,
  currency: 'USD',
  description: 'Build web tools',
  requirements: [],
  requiredSkills: ['JavaScript', 'React', 'TypeScript', 'Node.js'],
  niceToHaveSkills: [],
  experienceLevel: 'junior',
  postedAt: '2026-12-08',
  tags: ['Full Stack'],
};

describe('calculateMatchScore', () => {
  it('defines named weights summing to 100', () => {
    const sum =
      MATCH_SCORE_WEIGHTS.skills +
      MATCH_SCORE_WEIGHTS.experience +
      MATCH_SCORE_WEIGHTS.roleFit +
      MATCH_SCORE_WEIGHTS.workMode +
      MATCH_SCORE_WEIGHTS.location +
      MATCH_SCORE_WEIGHTS.salary;
    expect(sum).toBe(100);
  });

  it('scores 100 on a perfect match', () => {
    const result = calculateMatchScore(baseProfile, baseJob);
    expect(result.total).toBe(100);
    expect(result.matchedSkills).toEqual([
      'JavaScript',
      'React',
      'TypeScript',
      'Node.js',
    ]);
    expect(result.missingSkills).toEqual([]);
  });

  it('scores very low on a zero skill/role/workMode/salary match', () => {
    const mismatchedJob: Job = {
      ...baseJob,
      title: 'Principal Embedded Firmware Architect',
      location: 'Munich, Germany',
      workMode: 'onsite',
      salaryMin: 40000,
      salaryMax: 50000,
      experienceLevel: 'lead',
      requiredSkills: ['Rust', 'C++', 'RTOS', 'VHDL'],
      tags: ['Hardware'],
    };

    const result = calculateMatchScore(baseProfile, mismatchedJob);
    expect(result.matchedSkills).toEqual([]);
    expect(result.missingSkills).toEqual(['Rust', 'C++', 'RTOS', 'VHDL']);
    expect(result.breakdown.skills).toBe(0);
    expect(result.breakdown.roleFit).toBe(0);
    expect(result.breakdown.workMode).toBe(0);
    expect(result.total).toBeLessThan(20);
  });

  it('handles partial skill overlap and reports matched vs missing skills', () => {
    const partialJob: Job = {
      ...baseJob,
      requiredSkills: ['React', 'TypeScript', 'Kubernetes', 'Terraform'],
    };
    const result = calculateMatchScore(baseProfile, partialJob);
    expect(result.matchedSkills).toEqual(['React', 'TypeScript']);
    expect(result.missingSkills).toEqual(['Kubernetes', 'Terraform']);
    expect(result.breakdown.skills).toBe(23);
  });

  it('handles missing salary without NaN or crashes', () => {
    const noSalaryJob: Job = {
      ...baseJob,
      salaryMin: undefined,
      salaryMax: undefined,
    };
    const result = calculateMatchScore(baseProfile, noSalaryJob);
    expect(Number.isNaN(result.total)).toBe(false);
    expect(result.breakdown.salary).toBe(5);
    expect(result.total).toBe(95);
  });

  it('penalizes remote vs onsite mismatch', () => {
    const onsiteJob: Job = {
      ...baseJob,
      location: 'Austin, TX',
      workMode: 'onsite',
    };
    const result = calculateMatchScore(baseProfile, onsiteJob);
    expect(result.breakdown.workMode).toBe(0);
    expect(result.breakdown.location).toBe(0);
  });

  it('matches skills case-insensitively and across aliases (JS, React.js, k8s, Postgres)', () => {
    expect(normalizeSkill('JS')).toBe('javascript');
    expect(normalizeSkill('React.js')).toBe('react');

    const aliasProfile: UserProfile = {
      ...baseProfile,
      skills: [
        { name: 'JS', level: 'advanced' },
        { name: 'React.js', level: 'advanced' },
        { name: 'k8s', level: 'intermediate' },
        { name: 'postgres', level: 'intermediate' },
      ],
    };
    const aliasJob: Job = {
      ...baseJob,
      requiredSkills: ['JavaScript', 'React', 'Kubernetes', 'PostgreSQL'],
    };

    const result = calculateMatchScore(aliasProfile, aliasJob);
    expect(result.matchedSkills).toEqual([
      'JavaScript',
      'React',
      'Kubernetes',
      'PostgreSQL',
    ]);
    expect(result.missingSkills).toEqual([]);
    expect(result.breakdown.skills).toBe(MATCH_SCORE_WEIGHTS.skills);
  });

  it('handles a completely empty profile without NaN or crashes', () => {
    const emptyProfile: UserProfile = {
      id: 'empty',
      name: '',
      email: '',
      headline: '',
      bio: '',
      location: '',
      education: [],
      experience: [],
      yearsExperience: 0,
      skills: [],
      targetRoles: [],
      preferredWorkMode: 'remote',
      expectedSalary: { min: 0, max: 0, currency: 'USD' },
      links: {},
    };

    const result = calculateMatchScore(emptyProfile, baseJob);
    expect(Number.isNaN(result.total)).toBe(false);
    expect(result.breakdown.skills).toBe(0);
    expect(result.breakdown.experience).toBe(0);
    expect(result.breakdown.roleFit).toBe(0);
    expect(result.total).toBeGreaterThanOrEqual(0);
    expect(result.total).toBeLessThanOrEqual(20);
  });

  it('handles a job with no requiredSkills gracefully', () => {
    const openJob: Job = {
      ...baseJob,
      requiredSkills: [],
    };
    const result = calculateMatchScore(baseProfile, openJob);
    expect(Number.isNaN(result.total)).toBe(false);
    expect(result.matchedSkills).toEqual([]);
    expect(result.missingSkills).toEqual([]);
    expect(result.breakdown.skills).toBe(23);
  });

  it('rewards preferredWorkMode "any" for any job work mode', () => {
    const flexibleProfile: UserProfile = {
      ...baseProfile,
      preferredWorkMode: 'any',
    };
    const onsiteJob: Job = { ...baseJob, workMode: 'onsite' };
    const result = calculateMatchScore(flexibleProfile, onsiteJob);
    expect(result.breakdown.workMode).toBe(MATCH_SCORE_WEIGHTS.workMode);
  });

  it('sorts jobs descending by match score without mutating the input array', () => {
    const lowJob: Job = {
      ...baseJob,
      id: 'low',
      title: 'COBOL Specialist',
      requiredSkills: ['COBOL', 'JCL'],
      workMode: 'onsite',
      location: 'Zurich',
    };
    const midJob: Job = {
      ...baseJob,
      id: 'mid',
      requiredSkills: ['React', 'TypeScript', 'Rust', 'Go'],
    };
    const input = [lowJob, midJob, baseJob];
    const sorted = sortJobsByScore(baseProfile, input);

    expect(sorted.map((j) => j.id)).toEqual(['j1', 'mid', 'low']);
    expect(input.map((j) => j.id)).toEqual(['low', 'mid', 'j1']);
  });
});
