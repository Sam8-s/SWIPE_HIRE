import type { Job, MatchScoreBreakdown, MatchScoreResult, UserProfile } from '../types';

export const MATCH_SCORE_WEIGHTS = {
  skills: 45,
  experience: 20,
  roleFit: 15,
  workMode: 6,
  location: 4,
  salary: 10,
} as const;

const SKILL_ALIASES: Record<string, string> = {
  js: 'javascript',
  ecmascript: 'javascript',
  ts: 'typescript',
  reactjs: 'react',
  'react.js': 'react',
  nextjs: 'next.js',
  'next js': 'next.js',
  nodejs: 'node.js',
  'node js': 'node.js',
  node: 'node.js',
  vuejs: 'vue.js',
  'vue.js': 'vue.js',
  vue: 'vue.js',
  postgres: 'postgresql',
  psql: 'postgresql',
  k8s: 'kubernetes',
  tailwind: 'tailwind css',
  tailwindcss: 'tailwind css',
  py: 'python',
  python3: 'python',
  golang: 'go',
  ml: 'machine learning',
  ai: 'artificial intelligence',
  'amazon web services': 'aws',
  'google cloud': 'gcp',
  'google cloud platform': 'gcp',
  gql: 'graphql',
  'rest api': 'rest apis',
  restful: 'rest apis',
  cicd: 'ci/cd',
  'ci cd': 'ci/cd',
  html5: 'html',
  css3: 'css',
  mongo: 'mongodb',
  dotnet: 'c#',
  '.net': 'c#',
  'fast api': 'fastapi',
  ux: 'user research',
};

export function normalizeSkill(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  return SKILL_ALIASES[cleaned] ?? cleaned;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function scoreExperience(profile: UserProfile, job: Job): number {
  const max = MATCH_SCORE_WEIGHTS.experience;
  const hasAnyProfileData =
    profile.skills.length > 0 ||
    profile.experience.length > 0 ||
    profile.targetRoles.length > 0 ||
    (profile.yearsExperience ?? 0) > 0;

  if (!hasAnyProfileData) return 0;

  const years = profile.yearsExperience ?? profile.experience.length;

  switch (job.experienceLevel) {
    case 'intern':
    case 'entry':
      if (years <= 1) return max;
      if (years <= 3) return Math.round(max * 0.75);
      return Math.round(max * 0.5);
    case 'junior':
      if (years <= 2) return max;
      if (years <= 4) return Math.round(max * 0.75);
      return Math.round(max * 0.5);
    case 'mid':
      if (years >= 2 && years <= 5) return max;
      if (years === 1 || years === 6) return Math.round(max * 0.7);
      return Math.round(max * 0.45);
    case 'senior':
      if (years >= 5) return max;
      if (years >= 3) return Math.round(max * 0.6);
      return Math.round(max * 0.25);
    case 'lead':
      if (years >= 7) return max;
      if (years >= 5) return Math.round(max * 0.75);
      return Math.round(max * 0.2);
    default:
      return Math.round(max * 0.5);
  }
}

function scoreRoleFit(profile: UserProfile, job: Job): number {
  const max = MATCH_SCORE_WEIGHTS.roleFit;
  const candidates = [
    ...profile.targetRoles,
    ...(profile.headline ? [profile.headline] : []),
  ].filter(Boolean);

  if (candidates.length === 0) return 0;

  const jobTitleLower = job.title.toLowerCase();
  const jobTokens = new Set([
    ...tokenize(job.title),
    ...job.tags.flatMap((t) => tokenize(t)),
  ]);

  let bestScore = 0;

  for (const role of candidates) {
    const roleLower = role.trim().toLowerCase();
    if (!roleLower) continue;

    if (jobTitleLower.includes(roleLower) || roleLower.includes(jobTitleLower)) {
      return max;
    }

    const roleTokens = tokenize(roleLower);
    if (roleTokens.length === 0) continue;

    const overlap = roleTokens.filter((t) => jobTokens.has(t)).length;
    const ratio = overlap / roleTokens.length;
    const candidateScore = Math.round(ratio * max);
    if (candidateScore > bestScore) {
      bestScore = candidateScore;
    }
  }

  return Math.min(max, bestScore);
}

function scoreWorkModeAndLocation(
  profile: UserProfile,
  job: Job
): { workMode: number; location: number } {
  const maxMode = MATCH_SCORE_WEIGHTS.workMode;
  const maxLoc = MATCH_SCORE_WEIGHTS.location;

  let workMode = 0;
  if (profile.preferredWorkMode === 'any') {
    workMode = maxMode;
  } else if (profile.preferredWorkMode === job.workMode) {
    workMode = maxMode;
  } else if (
    profile.preferredWorkMode === 'hybrid' &&
    job.workMode === 'remote'
  ) {
    workMode = Math.round(maxMode * 0.67);
  } else if (
    profile.preferredWorkMode === 'remote' &&
    job.workMode === 'hybrid'
  ) {
    workMode = Math.round(maxMode * 0.33);
  } else {
    workMode = 0;
  }

  let location = 0;
  if (job.workMode === 'remote' && profile.preferredWorkMode !== 'onsite') {
    location = maxLoc;
  } else if (profile.location.trim()) {
    const profileTokens = tokenize(profile.location);
    const jobLocTokens = new Set(tokenize(job.location));
    const hasMatch = profileTokens.some((t) => jobLocTokens.has(t));
    location = hasMatch ? maxLoc : 0;
  } else {
    location = 0;
  }

  return { workMode, location };
}

function scoreSalary(profile: UserProfile, job: Job): number {
  const max = MATCH_SCORE_WEIGHTS.salary;
  const hasJobSalary =
    (typeof job.salaryMin === 'number' && job.salaryMin > 0) ||
    (typeof job.salaryMax === 'number' && job.salaryMax > 0);
  const hasUserSalary =
    profile.expectedSalary &&
    (profile.expectedSalary.min > 0 || profile.expectedSalary.max > 0);

  if (!hasJobSalary || !hasUserSalary) {
    return Math.round(max * 0.5);
  }

  const jobMin = job.salaryMin ?? job.salaryMax ?? 0;
  const jobMax = job.salaryMax ?? job.salaryMin ?? jobMin;
  const userMin = profile.expectedSalary.min || 0;
  const userMax = profile.expectedSalary.max || userMin;

  if (jobMax >= userMin && jobMin <= userMax) {
    return max;
  }
  if (jobMin > userMax) {
    return max;
  }
  if (jobMax >= userMin * 0.85) {
    return Math.round(max * 0.6);
  }
  return Math.round(max * 0.2);
}

export function calculateMatchScore(
  profile: UserProfile,
  job: Job
): MatchScoreResult {
  const userSkillsMap = new Map<string, string>();
  for (const s of profile.skills ?? []) {
    if (!s?.name) continue;
    userSkillsMap.set(normalizeSkill(s.name), s.level);
  }

  const requiredSkills = (job.requiredSkills ?? []).filter(Boolean);
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const reqSkill of requiredSkills) {
    const norm = normalizeSkill(reqSkill);
    if (userSkillsMap.has(norm)) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  let skillsScore = 0;
  if (requiredSkills.length === 0) {
    skillsScore =
      userSkillsMap.size > 0
        ? Math.round(MATCH_SCORE_WEIGHTS.skills * 0.5)
        : 0;
  } else {
    const ratio = matchedSkills.length / requiredSkills.length;
    const niceToHave = (job.niceToHaveSkills ?? []).filter((s) =>
      userSkillsMap.has(normalizeSkill(s))
    ).length;
    const niceBonus =
      job.niceToHaveSkills && job.niceToHaveSkills.length > 0
        ? Math.min(4, Math.round((niceToHave / job.niceToHaveSkills.length) * 4))
        : 0;
    skillsScore = Math.min(
      MATCH_SCORE_WEIGHTS.skills,
      Math.round(ratio * MATCH_SCORE_WEIGHTS.skills) + (ratio > 0 ? niceBonus : 0)
    );
  }

  const experience = scoreExperience(profile, job);
  const roleFit = scoreRoleFit(profile, job);
  const { workMode, location } = scoreWorkModeAndLocation(profile, job);
  const salary = scoreSalary(profile, job);

  const breakdown: MatchScoreBreakdown = {
    skills: skillsScore,
    experience,
    roleFit,
    workMode,
    location,
    salary,
  };

  const rawTotal =
    breakdown.skills +
    breakdown.experience +
    (breakdown.roleFit ?? 0) +
    breakdown.workMode +
    breakdown.location +
    breakdown.salary;

  const total = Number.isFinite(rawTotal)
    ? Math.min(100, Math.max(0, Math.round(rawTotal)))
    : 0;

  return {
    total,
    breakdown,
    matchedSkills,
    missingSkills,
  };
}

export function sortJobsByScore(profile: UserProfile, jobs: Job[]): Job[] {
  return [...jobs].sort(
    (a, b) =>
      calculateMatchScore(profile, b).total -
      calculateMatchScore(profile, a).total
  );
}

export function scoreAndSortJobs(
  profile: UserProfile,
  jobs: Job[]
): Array<{ job: Job; match: MatchScoreResult }> {
  return jobs
    .map((job) => ({ job, match: calculateMatchScore(profile, job) }))
    .sort((a, b) => b.match.total - a.match.total);
}
