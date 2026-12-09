import type { MatchScoreResult, RoadmapStep, UserProfile } from '@/types';

export interface SanitizedCopilotContext {
  page: string;
  profile: {
    name: string;
    headline: string;
    bio: string;
    location: string;
    yearsExperience: number;
    skills: Array<{ name: string; level: string }>;
    targetRoles: string[];
    preferredWorkMode: string;
  };
  activeJob?: {
    id: string;
    title: string;
    company: string;
    location: string;
    workMode: string;
    experienceLevel: string;
    requiredSkills: string[];
    descriptionSnippet: string;
  } | null;
  matchResult?: MatchScoreResult | null;
  roadmapSummary: {
    total: number;
    done: number;
    inProgress: number;
    nextSteps: Array<{ title: string; relatedSkill: string; status: string }>;
  };
}

export function sanitizeProfileForCopilot(
  profile: UserProfile
): SanitizedCopilotContext['profile'] {
  return {
    name: profile.name || 'Candidate',
    headline: profile.headline || '',
    bio: (profile.bio || '').slice(0, 400),
    location: profile.location || '',
    yearsExperience: profile.yearsExperience ?? profile.experience.length,
    skills: (profile.skills ?? []).slice(0, 25).map((s) => ({
      name: s.name,
      level: s.level,
    })),
    targetRoles: (profile.targetRoles ?? []).slice(0, 8),
    preferredWorkMode: profile.preferredWorkMode || 'any',
  };
}

export function generateDeterministicCopilotReply(
  message: string,
  ctx: SanitizedCopilotContext
): string {
  const lower = message.toLowerCase();
  const skillsList = ctx.profile.skills.map((s) => s.name);
  const topSkills = skillsList.slice(0, 4).join(', ') || 'your core skills';
  const targetRole = ctx.profile.targetRoles[0] || 'Software Engineer';

  if (
    ctx.activeJob &&
    (lower.includes('cover letter') || lower.includes('application'))
  ) {
    const matched =
      ctx.matchResult?.matchedSkills.slice(0, 4).join(', ') || topSkills;
    return [
      `### Cover Letter Draft — ${ctx.activeJob.title} at ${ctx.activeJob.company}`,
      '',
      `Dear ${ctx.activeJob.company} Hiring Team,`,
      '',
      `I am excited to apply for the **${ctx.activeJob.title}** position. With hands-on experience in **${matched}**, I enjoy building reliable, user-focused products and collaborating closely across engineering and product teams.`,
      '',
      `In my recent work (${ctx.profile.headline || targetRole}), I have focused on shipping clean, maintainable solutions using ${topSkills}. I am especially drawn to ${ctx.activeJob.company}'s focus on ${ctx.activeJob.workMode} collaboration and would love to contribute from day one.`,
      '',
      `Thank you for your consideration,`,
      `**${ctx.profile.name}**`,
    ].join('\n');
  }

  if (
    lower.includes('interview') ||
    lower.includes('questions') ||
    lower.includes('prep')
  ) {
    const focusSkill =
      ctx.matchResult?.missingSkills[0] ||
      ctx.activeJob?.requiredSkills[0] ||
      skillsList[0] ||
      'System Design';
    const roleLabel = ctx.activeJob
      ? `${ctx.activeJob.title} (${ctx.activeJob.company})`
      : targetRole;
    return [
      `### Interview Practice for ${roleLabel}`,
      '',
      `1. **Architecture & Tradeoffs**: Walk through a recent project built with **${topSkills}**. What bottleneck did you hit and how did you measure the fix?`,
      `2. **Core Skill Deep-Dive (${focusSkill})**: How do you structure error handling, testing, and performance optimization when working with **${focusSkill}**?`,
      `3. **Debugging Scenario**: A production API latency spike affects 10% of requests. How do you isolate whether it is database, network, or client rendering?`,
      `4. **Behavioral (STAR)**: Tell me about a time requirements changed mid-sprint. How did you re-prioritize and communicate tradeoffs?`,
    ].join('\n');
  }

  if (
    ctx.activeJob &&
    (lower.includes('match') ||
      lower.includes('why') ||
      lower.includes('fit') ||
      lower.includes('score'))
  ) {
    const total = ctx.matchResult?.total ?? 75;
    const matched =
      ctx.matchResult?.matchedSkills.join(', ') || 'general engineering skills';
    const missing =
      ctx.matchResult?.missingSkills.join(', ') || 'none — strong coverage';
    return [
      `### Match Analysis: ${ctx.activeJob.title} at ${ctx.activeJob.company} (**${total}%**)`,
      '',
      `- **Strongest overlap**: You already bring **${matched}**.`,
      `- **Primary gaps to bridge**: ${missing}.`,
      `- **Work mode & experience**: ${ctx.activeJob.workMode} role (${ctx.activeJob.experienceLevel} level) compared against your ${ctx.profile.yearsExperience} yr(s) and **${ctx.profile.preferredWorkMode}** preference.`,
      '',
      `Tip: Emphasize projects demonstrating **${ctx.matchResult?.matchedSkills[0] ?? topSkills}** and build a small demo covering **${ctx.matchResult?.missingSkills[0] ?? 'testing & deployment'}**.`,
    ].join('\n');
  }

  if (
    lower.includes('headline') ||
    lower.includes('bio') ||
    lower.includes('profile') ||
    lower.includes('rewrite')
  ) {
    return [
      `### Profile Upgrade Suggestions`,
      '',
      `**Headline options for ${targetRole}:**`,
      `- \`${targetRole} | ${topSkills} · Building fast, user-first products\``,
      `- \`${ctx.profile.yearsExperience}+ yrs ${targetRole} specializing in ${skillsList.slice(0, 3).join(' & ') || 'Full-Stack Web'}\``,
      '',
      `**Tightened Bio Draft:**`,
      `> ${targetRole} with hands-on experience in ${topSkills}. Focused on shipping reliable, tested features end-to-end and continuously leveling up in ${ctx.roadmapSummary.nextSteps[0]?.relatedSkill || 'cloud architecture'}.`,
    ].join('\n');
  }

  if (
    lower.includes('learn') ||
    lower.includes('next') ||
    lower.includes('roadmap') ||
    lower.includes('gap')
  ) {
    const next = ctx.roadmapSummary.nextSteps[0];
    return [
      `### Next Best Learning Steps`,
      '',
      `You have completed **${ctx.roadmapSummary.done} of ${ctx.roadmapSummary.total}** roadmap steps toward **${targetRole}**.`,
      '',
      next
        ? `- **Focus next**: **${next.title}** (related skill: \`${next.relatedSkill}\`, status: \`${next.status}\`).`
        : `- **Focus next**: Pick your top missing skill from saved jobs and build a focused 1-week mini-project.`,
      `- **Quick win**: Document your implementation in a clean GitHub README with screenshots and attach it as Proof of Skill on the Readiness dashboard.`,
    ].join('\n');
  }

  return [
    `Here is a quick tailored summary for **${ctx.profile.name}** (${ctx.page} view):`,
    '',
    `- **Target Role**: ${targetRole}`,
    `- **Core Strengths**: ${topSkills}`,
    `- **Roadmap Progress**: ${ctx.roadmapSummary.done}/${ctx.roadmapSummary.total} steps done`,
    ctx.activeJob
      ? `- **Viewing**: ${ctx.activeJob.title} at ${ctx.activeJob.company} (${ctx.matchResult?.total ?? 75}% match)`
      : `- Ask me to explain a match, draft a cover letter, improve your headline, or generate interview questions!`,
  ].join('\n');
}

export function generateFallbackRoadmapSteps(
  ctx: SanitizedCopilotContext
): RoadmapStep[] {
  const missing =
    ctx.matchResult?.missingSkills.slice(0, 3) ??
    ctx.roadmapSummary.nextSteps
      .map((s) => s.relatedSkill)
      .filter(Boolean)
      .slice(0, 3);

  const skills =
    missing.length > 0 ? missing : ['TypeScript', 'PostgreSQL', 'Docker'];

  const steps: RoadmapStep[] = [];
  skills.forEach((skill, idx) => {
    steps.push({
      id: `ai-demo-skill-${idx}-${Date.now()}`,
      title: `Master ${skill} Core Patterns`,
      description: `Complete hands-on exercises and build a reference cheat-sheet for ${skill} tailored to ${ctx.profile.targetRoles[0] ?? 'your target role'}.`,
      category: 'skills',
      status: idx === 0 ? 'in-progress' : 'todo',
      estimatedWeeks: 2,
      resources: [{ label: 'Roadmap.sh', url: 'https://roadmap.sh' }],
      relatedSkill: skill,
      sortOrder: idx * 2,
      createdAt: new Date().toISOString(),
    });
    steps.push({
      id: `ai-demo-proj-${idx}-${Date.now()}`,
      title: `Ship a Mini-Project with ${skill}`,
      description: `Build and deploy a concise portfolio project showcasing ${skill} with tests and documentation.`,
      category: 'project',
      status: 'todo',
      estimatedWeeks: 3,
      resources: [{ label: 'GitHub Docs', url: 'https://docs.github.com' }],
      relatedSkill: skill,
      sortOrder: idx * 2 + 1,
      createdAt: new Date().toISOString(),
    });
  });

  return steps;
}
