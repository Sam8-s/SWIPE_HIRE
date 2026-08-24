export type LocationType = 'remote' | 'hybrid' | 'onsite' | 'any';

export type ExperienceLevel = 'entry' | 'junior' | 'mid' | 'senior' | 'lead';

export type ApplicationStatus = 'NOT_APPLIED' | 'APPLIED' | 'INTERVIEWING' | 'OFFER' | 'REJECTED';

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  locationType: LocationType;
  salaryRange: string;
  experienceLevel: ExperienceLevel;
  requiredSkills: string[];
  description: string;
  responsibilities: string[];
  requirements: string[];
  postedAt: string;
  matchScore?: number;
}

export interface SavedJob extends Job {
  status: ApplicationStatus;
  readinessScore: number;
  savedAt: string;
  updatedAt: string;
}