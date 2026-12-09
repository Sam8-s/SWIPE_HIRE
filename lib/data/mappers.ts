import type { Database, Json } from '../../types/database';
import type {
  CopilotContext,
  CopilotMessage,
  Education,
  EmploymentSituation,
  EmploymentType,
  ExpectedSalary,
  Experience,
  ExperienceLevel,
  Job,
  JobSource,
  Match,
  MatchScoreBreakdown,
  MatchStatus,
  PreferredWorkMode,
  ProfileLinks,
  ProofOfSkill,
  RoadmapCategory,
  RoadmapResource,
  RoadmapStep,
  RoadmapStepStatus,
  SavedJob,
  Skill,
  SwipeAction,
  SwipeRecord,
  UserProfile,
  WorkMode,
} from '../../types';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
type JobRow = Database['public']['Tables']['jobs']['Row'];
type JobInsert = Database['public']['Tables']['jobs']['Insert'];
type SwipeRow = Database['public']['Tables']['swipes']['Row'];
type MatchRow = Database['public']['Tables']['matches']['Row'];
type SavedJobRow = Database['public']['Tables']['saved_jobs']['Row'];
type RoadmapStepRow = Database['public']['Tables']['roadmap_steps']['Row'];
type CopilotMessageRow =
  Database['public']['Tables']['copilot_messages']['Row'];

function asArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function asObject<T extends object>(val: unknown, fallback: T): T {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as T)
    : fallback;
}

export function mapProfileRowToDomain(row: ProfileRow): UserProfile {
  const rawSkills = asArray<Skill | string>(row.skills);
  const skills: Skill[] = rawSkills
    .map((item) => {
      if (typeof item === 'string') {
        return { name: item, level: 'intermediate' as const };
      }
      return {
        name: item.name ?? '',
        level: item.level ?? 'intermediate',
      };
    })
    .filter((s) => s.name.length > 0);

  const salary = asObject<ExpectedSalary>(row.expected_salary, {
    min: 60000,
    max: 120000,
    currency: 'USD',
  });

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatarUrl: row.avatar_url ?? undefined,
    headline: row.headline,
    bio: row.bio,
    location: row.location,
    education: asArray<Education>(row.education),
    experience: asArray<Experience>(row.experience),
    skills,
    targetRoles: row.target_roles ?? [],
    preferredWorkMode: (row.preferred_work_mode as PreferredWorkMode) ?? 'any',
    expectedSalary: salary,
    resumeUrl: row.resume_url ?? undefined,
    resumeFileName: row.resume_file_name ?? undefined,
    links: asObject<ProfileLinks>(row.links, {}),
    currentSituation:
      (row.current_situation as EmploymentSituation | null) ?? undefined,
    yearsExperience: row.years_experience,
    onboardingComplete: row.onboarding_complete,
    profileStrength: row.profile_strength,
  };
}

export function mapDomainProfileToInsert(profile: UserProfile): ProfileInsert {
  return {
    id: profile.id,
    email: profile.email,
    name: profile.name,
    avatar_url: profile.avatarUrl ?? null,
    headline: profile.headline,
    bio: profile.bio,
    location: profile.location,
    skills: profile.skills as unknown as Json,
    education: profile.education as unknown as Json,
    experience: profile.experience as unknown as Json,
    target_roles: profile.targetRoles,
    preferred_work_mode: profile.preferredWorkMode,
    expected_salary: profile.expectedSalary as unknown as Json,
    links: profile.links as unknown as Json,
    current_situation: profile.currentSituation ?? null,
    years_experience: profile.yearsExperience ?? 0,
    resume_url: profile.resumeUrl ?? null,
    resume_file_name: profile.resumeFileName ?? null,
    onboarding_complete: Boolean(profile.onboardingComplete),
    profile_strength: profile.profileStrength ?? 30,
  };
}

function sanitizeDisplayText(val: string | null | undefined): string {
  if (!val) return '';
  return val.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function mapJobRowToDomain(row: JobRow): Job {
  return {
    id: row.id,
    title: sanitizeDisplayText(row.title),
    company: sanitizeDisplayText(row.company),
    logoUrl: row.company_logo_url ?? undefined,
    location: sanitizeDisplayText(row.location),
    country: row.country ?? undefined,
    workMode: (row.work_mode as WorkMode) ?? 'remote',
    employmentType: (row.employment_type as EmploymentType) ?? 'full-time',
    salaryMin: row.salary_min ?? undefined,
    salaryMax: row.salary_max ?? undefined,
    currency: row.currency || 'USD',
    description: sanitizeDisplayText(row.description),
    responsibilities: row.responsibilities ?? [],
    requirements: row.requirements ?? [],
    requiredSkills: row.required_skills ?? [],
    niceToHaveSkills: row.nice_to_have_skills ?? [],
    experienceLevel: (row.experience_level as ExperienceLevel) ?? 'entry',
    postedAt: row.posted_at,
    tags: row.tags ?? [],
    source: (row.source as JobSource) ?? 'mock',
    sourceId: row.source_id,
    applyUrl: row.apply_url ?? undefined,
    isActive: row.is_active,
  };
}

export function mapDomainJobToInsert(
  job: Job,
  dedupHash?: string
): JobInsert {
  return {
    id: job.id,
    source: job.source ?? 'mock',
    source_id: job.sourceId ?? job.id,
    dedup_hash: dedupHash ?? null,
    title: job.title,
    company: job.company,
    company_logo_url: job.logoUrl ?? null,
    location: job.location,
    country: job.country ?? null,
    work_mode: job.workMode,
    employment_type: job.employmentType,
    salary_min: job.salaryMin ?? null,
    salary_max: job.salaryMax ?? null,
    currency: job.currency || 'USD',
    description: job.description,
    responsibilities: job.responsibilities ?? [],
    requirements: job.requirements ?? [],
    required_skills: job.requiredSkills ?? [],
    nice_to_have_skills: job.niceToHaveSkills ?? [],
    tags: job.tags ?? [],
    experience_level: job.experienceLevel,
    apply_url: job.applyUrl ?? null,
    posted_at: job.postedAt
      ? new Date(job.postedAt).toISOString()
      : new Date().toISOString(),
    is_active: job.isActive ?? true,
  };
}

export function mapSwipeRowToDomain(row: SwipeRow): SwipeRecord {
  return {
    jobId: row.job_id,
    action: row.action as SwipeAction,
    timestamp: row.created_at,
  };
}

export function mapMatchRowToDomain(row: MatchRow, job: Job): Match {
  return {
    id: row.id,
    job,
    score: row.score,
    scoreBreakdown: row.score_breakdown
      ? (row.score_breakdown as unknown as MatchScoreBreakdown)
      : undefined,
    status: row.status as MatchStatus,
    matchedAt: row.matched_at,
    updatedAt: row.updated_at,
  };
}

export function mapSavedJobRowToDomain(row: SavedJobRow, job: Job): SavedJob {
  return {
    id: row.id,
    job,
    savedAt: row.created_at,
    notes: row.notes ?? undefined,
  };
}

export function mapRoadmapStepRowToDomain(row: RoadmapStepRow): RoadmapStep {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as RoadmapCategory,
    status: row.status as RoadmapStepStatus,
    estimatedWeeks: row.estimated_weeks,
    resources: asArray<RoadmapResource>(row.resources),
    relatedSkill: row.related_skill,
    sortOrder: row.sort_order,
    proof: row.proof ? (row.proof as unknown as ProofOfSkill) : undefined,
    createdAt: row.created_at,
  };
}

export function mapCopilotMessageRowToDomain(
  row: CopilotMessageRow
): CopilotMessage {
  return {
    id: row.id,
    role: row.role as 'user' | 'assistant',
    content: row.content,
    createdAt: row.created_at,
    context: row.context
      ? (row.context as unknown as CopilotContext)
      : undefined,
  };
}
