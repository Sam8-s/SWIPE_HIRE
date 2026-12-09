import {
  CopilotMessage,
  Job,
  Match,
  MatchScoreBreakdown,
  MatchStatus,
  ProofOfSkill,
  ReadinessReport,
  RoadmapStep,
  RoadmapStepStatus,
  SavedJob,
  SwipeAction,
  SwipeRecord,
  UserProfile,
} from '@/types';

export type DataMode = 'supabase' | 'mock';

export interface GetJobsOptions {
  limit?: number;
  offset?: number;
  excludeSwiped?: boolean;
}

export interface DataService {
  readonly mode: DataMode;
  getJobs(options?: GetJobsOptions): Promise<Job[]>;
  getJobById(id: string): Promise<Job | null>;
  getProfile(): Promise<UserProfile | null>;
  upsertProfile(profile: UserProfile): Promise<UserProfile>;
  getSwipes(): Promise<SwipeRecord[]>;
  recordSwipe(
    job: Job,
    action: SwipeAction,
    score?: number,
    breakdown?: MatchScoreBreakdown
  ): Promise<void>;
  undoLastSwipe(): Promise<SwipeRecord | null>;
  resetSwipes(): Promise<void>;
  getMatches(): Promise<Match[]>;
  updateMatchStatus(matchId: string, status: MatchStatus): Promise<void>;
  removeMatch(matchId: string): Promise<void>;
  getSavedJobs(): Promise<SavedJob[]>;
  removeSavedJob(jobId: string): Promise<void>;
  moveSavedToMatches(jobId: string, score?: number): Promise<void>;
  getRoadmap(): Promise<RoadmapStep[]>;
  toggleRoadmapStep(
    stepId: string,
    nextStatus?: RoadmapStepStatus
  ): Promise<RoadmapStep[]>;
  replaceRoadmap(steps: RoadmapStep[]): Promise<RoadmapStep[]>;
  updateRoadmapStepProof(stepId: string, proof: ProofOfSkill): Promise<void>;
  getReadiness(): Promise<ReadinessReport>;
  getCopilotMessages(): Promise<CopilotMessage[]>;
  saveCopilotMessage(
    message: Omit<CopilotMessage, 'id' | 'createdAt'>
  ): Promise<CopilotMessage>;
  clearCopilotMessages(): Promise<void>;
  uploadResume?(file: File): Promise<{ url: string; fileName: string }>;
  signOut(): Promise<void>;
}
