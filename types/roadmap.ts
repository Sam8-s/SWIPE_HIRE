export type RoadmapItemType = 'project' | 'cert' | 'skill';

export interface ProofOfSkill {
  id?: string;
  itemId: string;
  githubUrl?: string;
  deployedUrl?: string;
  certBadgeUrl?: string;
  addedAt?: string;
}

export interface RoadmapItem {
  id: string;
  userId?: string;
  title: string;
  description?: string;
  type: RoadmapItemType;
  completed: boolean;
  dueDay: 30 | 60 | 90;
  position: number;
  proof?: ProofOfSkill;
  createdAt: string;
}