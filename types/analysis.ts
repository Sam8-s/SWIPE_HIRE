export interface MissingSkill {
  missingSkill: string;
  frequency: number;
  relatedJobs: string[];
}

export interface ProjectRecommendation {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  estimatedWeeks: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface CertRecommendation {
  id: string;
  name: string;
  provider: string;
  url: string;
  estimatedWeeks: number;
  relevantSkills: string[];
}

export interface SkillGapAnalysis {
  missingSkills: MissingSkill[];
  projects: ProjectRecommendation[];
  certifications: CertRecommendation[];
}