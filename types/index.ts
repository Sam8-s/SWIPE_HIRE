export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type PreferredWorkMode = WorkMode | 'any';

export type EmploymentType =
  | 'full-time'
  | 'part-time'
  | 'contract'
  | 'internship'
  | 'freelance';

export type ExperienceLevel =
  | 'intern'
  | 'entry'
  | 'junior'
  | 'mid'
  | 'senior'
  | 'lead';

export type JobSource = 'mock' | 'arbeitnow' | 'remotive' | 'jobicy' | 'muse';

export interface Job {
  id: string;
  title: string;
  company: string;
  logoUrl?: string;
  location: string;
  country?: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  salaryMin?: number;
  salaryMax?: number;
  currency: string;
  description: string;
  responsibilities?: string[];
  requirements: string[];
  requiredSkills: string[];
  niceToHaveSkills: string[];
  experienceLevel: ExperienceLevel;
  postedAt: string;
  tags: string[];
  source?: JobSource;
  sourceId?: string;
  applyUrl?: string;
  isActive?: boolean;
}

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface Skill {
  name: string;
  level: SkillLevel;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field?: string;
  startYear?: string;
  endYear?: string;
  current?: boolean;
}

export interface Experience {
  id: string;
  company: string;
  title: string;
  location?: string;
  startDate: string;
  endDate?: string;
  current?: boolean;
  description?: string;
}

export interface ProfileLinks {
  github?: string;
  linkedin?: string;
  portfolio?: string;
  website?: string;
}

export interface ExpectedSalary {
  min: number;
  max: number;
  currency: string;
}

export type EmploymentSituation =
  | 'Student'
  | 'Employed'
  | 'Freelancing'
  | 'Job Seeking';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  headline: string;
  bio: string;
  location: string;
  education: Education[];
  experience: Experience[];
  skills: Skill[];
  targetRoles: string[];
  preferredWorkMode: PreferredWorkMode;
  expectedSalary: ExpectedSalary;
  resumeUrl?: string;
  resumeFileName?: string;
  links: ProfileLinks;
  currentSituation?: EmploymentSituation;
  yearsExperience?: number;
  onboardingComplete?: boolean;
  profileStrength?: number;
}

export type SwipeAction = 'like' | 'pass' | 'save';

export interface SwipeRecord {
  jobId: string;
  action: SwipeAction;
  timestamp: string;
}

export type MatchStatus =
  | 'matched'
  | 'applied'
  | 'interview'
  | 'offer'
  | 'rejected';

export interface MatchScoreBreakdown {
  skills: number;
  experience: number;
  location: number;
  salary: number;
  workMode: number;
  roleFit?: number;
}

export interface MatchScoreResult {
  total: number;
  breakdown: MatchScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
}

export interface Match {
  id: string;
  job: Job;
  score: number;
  scoreBreakdown?: MatchScoreBreakdown;
  status: MatchStatus;
  matchedAt: string;
  updatedAt?: string;
}

export interface SavedJob {
  id: string;
  job: Job;
  savedAt: string;
  notes?: string;
}

export interface ReadinessCategoryScores {
  skills: number;
  experience: number;
  profileCompleteness: number;
  resumeStrength: number;
  interviewReadiness: number;
}

export interface SkillGap {
  skill: string;
  frequency: number;
  relatedJobs: string[];
}

export interface ReadinessReport {
  overallScore: number;
  categoryScores: ReadinessCategoryScores;
  strengths: string[];
  gaps: SkillGap[];
}

export type RoadmapCategory =
  | 'skills'
  | 'project'
  | 'certification'
  | 'interview'
  | 'portfolio';

export type RoadmapStepStatus = 'todo' | 'in-progress' | 'done';

export interface RoadmapResource {
  label: string;
  url: string;
}

export interface ProofOfSkill {
  itemId: string;
  githubUrl?: string;
  deployedUrl?: string;
  certBadgeUrl?: string;
  addedAt?: string;
}

export interface RoadmapStep {
  id: string;
  title: string;
  description: string;
  category: RoadmapCategory;
  status: RoadmapStepStatus;
  estimatedWeeks: number;
  resources: RoadmapResource[];
  relatedSkill: string;
  sortOrder?: number;
  proof?: ProofOfSkill;
  createdAt?: string;
}

export interface CopilotContext {
  page?: string;
  jobId?: string;
  jobTitle?: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  context?: CopilotContext;
}

export interface OnboardingFormData {
  situation: string;
  currentRole: string;
  yearsExp: string;
  education: string;
  skills: string[];
  targetRoles: string[];
  preferredLocation: PreferredWorkMode | '';
  salaryMin: number;
  salaryMax: number;
}

export interface IngestionRun {
  id: string;
  provider: JobSource | string;
  startedAt: string;
  finishedAt?: string;
  fetched: number;
  inserted: number;
  updated: number;
  error?: string;
}
