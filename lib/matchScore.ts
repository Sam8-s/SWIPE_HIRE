import { Job, LocationType } from '@/types/job';

interface UserMatchProfile {
  skills: string[];
  yearsExperience: number;
  preferredLocation: LocationType;
}

export function calculateMatchScore(user: UserMatchProfile, job: Job): number {
  // 1. Skill overlap (60% weight)
  let skillScore = 0;
  if (job.requiredSkills.length > 0) {
    const userSkillsLower = user.skills.map(s => s.toLowerCase());
    const matchingSkills = job.requiredSkills.filter(s => 
      userSkillsLower.includes(s.toLowerCase())
    );
    skillScore = (matchingSkills.length / job.requiredSkills.length) * 60;
  }

  // 2. Experience level match (20% weight)
  let expScore = 0;
  const exp = user.yearsExperience;
  switch (job.experienceLevel) {
    case 'entry':
    case 'junior':
      expScore = exp <= 2 ? 20 : 15;
      break;
    case 'mid':
      expScore = exp >= 2 && exp <= 5 ? 20 : 10;
      break;
    case 'senior':
    case 'lead':
      expScore = exp >= 5 ? 20 : 5;
      break;
    default:
      expScore = 10;
  }

  // 3. Location preference (20% weight)
  let locScore = 0;
  if (
    user.preferredLocation === 'any' ||
    job.locationType === user.preferredLocation ||
    job.locationType === 'remote'
  ) {
    locScore = 20;
  } else {
    locScore = 5;
  }

  const total = Math.round(skillScore + expScore + locScore);
  return Math.min(100, Math.max(0, total));
}