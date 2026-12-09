import type {
  Job,
  ReadinessReport,
  RoadmapStep,
  SkillGap,
  UserProfile,
} from '../types';
import { calculateMatchScore, normalizeSkill } from './matchScore';

export function calculateProfileCompleteness(
  profile: Partial<UserProfile>
): number {
  let score = 0;
  if (profile.name?.trim()) score += 10;
  if (profile.email?.trim()) score += 5;
  if (profile.headline?.trim()) score += 10;
  if (profile.bio?.trim()) score += 10;
  if (profile.location?.trim()) score += 10;
  if ((profile.skills?.length ?? 0) >= 3) score += 15;
  else if ((profile.skills?.length ?? 0) > 0) score += 8;
  if ((profile.education?.length ?? 0) >= 1) score += 10;
  if ((profile.experience?.length ?? 0) >= 1 || (profile.yearsExperience ?? 0) > 0)
    score += 10;
  if ((profile.targetRoles?.length ?? 0) >= 1) score += 10;
  if (profile.resumeFileName?.trim() || profile.resumeUrl?.trim()) score += 5;
  if (
    profile.links &&
    (profile.links.github?.trim() ||
      profile.links.linkedin?.trim() ||
      profile.links.portfolio?.trim() ||
      profile.links.website?.trim())
  ) {
    score += 5;
  }
  return Math.min(100, Math.max(0, Math.round(score)));
}

export function computeReadinessReport(
  profile: UserProfile,
  targetJobs: Job[],
  roadmap: RoadmapStep[]
): ReadinessReport {
  const userSkillsMap = new Map<string, string>();
  for (const s of profile.skills ?? []) {
    if (s.name?.trim()) {
      userSkillsMap.set(normalizeSkill(s.name), s.name.trim());
    }
  }

  const gapCounter = new Map<
    string,
    { display: string; count: number; companies: Set<string> }
  >();
  const strengthCounter = new Map<string, number>();

  let skillMatchSum = 0;
  for (const job of targetJobs) {
    const res = calculateMatchScore(profile, job);
    skillMatchSum +=
      job.requiredSkills.length > 0
        ? (res.matchedSkills.length / job.requiredSkills.length) * 100
        : 60;

    for (const matched of res.matchedSkills) {
      const key = normalizeSkill(matched);
      strengthCounter.set(key, (strengthCounter.get(key) ?? 0) + 1);
    }

    for (const missing of res.missingSkills) {
      const key = normalizeSkill(missing);
      const existing = gapCounter.get(key) ?? {
        display: missing,
        count: 0,
        companies: new Set<string>(),
      };
      existing.count += 1;
      existing.companies.add(job.company);
      gapCounter.set(key, existing);
    }
  }

  const gaps: SkillGap[] = Array.from(gapCounter.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((entry) => ({
      skill: entry.display,
      frequency: entry.count,
      relatedJobs: Array.from(entry.companies).slice(0, 4),
    }));

  const strengths = Array.from(strengthCounter.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([key]) => userSkillsMap.get(key) ?? key);

  if (strengths.length === 0) {
    for (const s of profile.skills.slice(0, 5)) {
      strengths.push(s.name);
    }
  }

  const totalSteps = roadmap.length;
  const doneSteps = roadmap.filter((s) => s.status === 'done').length;
  const inProgressSteps = roadmap.filter(
    (s) => s.status === 'in-progress'
  ).length;
  const roadmapCompletionRatio =
    totalSteps > 0 ? (doneSteps + inProgressSteps * 0.4) / totalSteps : 0;

  const avgSkillCoverage =
    targetJobs.length > 0
      ? skillMatchSum / targetJobs.length
      : Math.min(80, profile.skills.length * 10);

  const skillsScore = Math.min(
    100,
    Math.round(avgSkillCoverage * 0.8 + roadmapCompletionRatio * 20)
  );

  const years = profile.yearsExperience ?? profile.experience.length;
  const projectStepsDone = roadmap.filter(
    (s) =>
      (s.category === 'project' || s.category === 'portfolio') &&
      s.status === 'done'
  ).length;
  const experienceScore = Math.min(
    100,
    Math.round(
      Math.min(75, years * 15 + profile.experience.length * 18) +
        projectStepsDone * 10 +
        (profile.education.length > 0 ? 10 : 0)
    )
  );

  const profileCompleteness = calculateProfileCompleteness(profile);

  const resumeStrength = Math.min(
    100,
    Math.round(
      (profile.resumeFileName || profile.resumeUrl ? 40 : 10) +
        (profile.experience.length > 0 ? 25 : 0) +
        (profile.education.length > 0 ? 15 : 0) +
        (profile.bio?.trim().length >= 30 ? 10 : 0) +
        (profile.links?.github || profile.links?.linkedin ? 10 : 0)
    )
  );

  const interviewStepsDone = roadmap.filter(
    (s) => s.category === 'interview' && s.status === 'done'
  ).length;
  const interviewReadiness = Math.min(
    100,
    Math.round(
      35 +
        roadmapCompletionRatio * 45 +
        interviewStepsDone * 15 +
        (profile.skills.length >= 5 ? 10 : 0)
    )
  );

  const overallScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        skillsScore * 0.3 +
          experienceScore * 0.2 +
          profileCompleteness * 0.2 +
          resumeStrength * 0.15 +
          interviewReadiness * 0.15
      )
    )
  );

  return {
    overallScore,
    categoryScores: {
      skills: skillsScore,
      experience: experienceScore,
      profileCompleteness,
      resumeStrength,
      interviewReadiness,
    },
    strengths,
    gaps,
  };
}

const RESOURCE_LINKS: Record<string, { label: string; url: string }> = {
  typescript: { label: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/' },
  react: { label: 'React Docs', url: 'https://react.dev/learn' },
  'next.js': { label: 'Next.js Learn', url: 'https://nextjs.org/learn' },
  postgresql: { label: 'PostgreSQL Tutorial', url: 'https://www.postgresqltutorial.com/' },
  docker: { label: 'Docker Get Started', url: 'https://docs.docker.com/get-started/' },
  kubernetes: { label: 'Kubernetes Basics', url: 'https://kubernetes.io/docs/tutorials/' },
  python: { label: 'Python Docs', url: 'https://docs.python.org/3/tutorial/' },
  aws: { label: 'AWS Skill Builder', url: 'https://explore.skillbuilder.aws/' },
  graphql: { label: 'GraphQL Learn', url: 'https://graphql.org/learn/' },
  fastapi: { label: 'FastAPI Tutorial', url: 'https://fastapi.tiangolo.com/tutorial/' },
};

export function generateRoadmapFromGaps(
  gaps: SkillGap[],
  existingSteps: RoadmapStep[]
): RoadmapStep[] {
  const completedSteps = existingSteps.filter((s) => s.status === 'done');
  const completedSkills = new Set(
    completedSteps.map((s) => normalizeSkill(s.relatedSkill))
  );

  const generated: RoadmapStep[] = [];
  let sortOrder = completedSteps.length;

  const topGaps = gaps.slice(0, 4);
  topGaps.forEach((gap, idx) => {
    const norm = normalizeSkill(gap.skill);
    if (completedSkills.has(norm)) return;

    const resource = RESOURCE_LINKS[norm] ?? {
      label: `${gap.skill} Guide`,
      url: `https://roadmap.sh`,
    };

    generated.push({
      id: `gap-skill-${norm.replace(/[^a-z0-9]/g, '-')}-${idx}`,
      title: `Learn ${gap.skill} Core Fundamentals`,
      description: `Requested by ${gap.frequency} target role${gap.frequency === 1 ? '' : 's'} (${gap.relatedJobs.join(', ')}). Focus on core patterns and idiomatic usage.`,
      category: 'skills',
      status: idx === 0 ? 'in-progress' : 'todo',
      estimatedWeeks: 2,
      resources: [resource],
      relatedSkill: gap.skill,
      sortOrder: sortOrder++,
      createdAt: new Date().toISOString(),
    });

    if (idx < 2) {
      generated.push({
        id: `gap-proj-${norm.replace(/[^a-z0-9]/g, '-')}-${idx}`,
        title: `Build a Portfolio Mini-Project using ${gap.skill}`,
        description: `Ship a small, deployed project demonstrating ${gap.skill} in a real production workflow.`,
        category: 'project',
        status: 'todo',
        estimatedWeeks: 3,
        resources: [resource],
        relatedSkill: gap.skill,
        sortOrder: sortOrder++,
        createdAt: new Date().toISOString(),
      });
    }
  });

  if (generated.length === 0 && completedSteps.length === 0) {
    return existingSteps;
  }

  generated.push({
    id: `gap-interview-${Date.now()}`,
    title: 'Complete 3 Technical & Behavioral Mock Interviews',
    description:
      'Practice explaining your project architecture and target-role skills concisely.',
    category: 'interview',
    status: 'todo',
    estimatedWeeks: 2,
    resources: [
      { label: 'Tech Interview Handbook', url: 'https://www.techinterviewhandbook.org/' },
    ],
    relatedSkill: gaps[0]?.skill ?? 'System Design',
    sortOrder: sortOrder++,
    createdAt: new Date().toISOString(),
  });

  return [...completedSteps, ...generated];
}
