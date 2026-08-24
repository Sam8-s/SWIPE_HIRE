import { LocationType } from './job';

export type EmploymentSituation = 'Student' | 'Employed' | 'Freelancing' | 'Job Seeking';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  currentSituation?: EmploymentSituation;
  currentRole?: string;
  yearsExperience: number;
  education?: string;
  skills: string[];
  targetRoles: string[];
  preferredLocation: LocationType;
  salaryMin: number;
  salaryMax: number;
  resumeUrl?: string;
  profileStrength: number;
}

export interface UserSwipe {
  id: string;
  userId: string;
  jobId: string;
  direction: 'left' | 'right' | 'up';
  swipedAt: string;
}