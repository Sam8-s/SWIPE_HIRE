import { createClient } from '@/lib/supabase/client';
import {
  getJobById as getMockJobById,
  getJobs as getMockJobs,
  getReadiness as getMockReadiness,
  getRoadmap as getMockRoadmap,
} from '@/lib/mockData';
import { calculateMatchScore } from '@/lib/matchScore';
import type { Json } from '@/types/database';
import type {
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
import {
  mapCopilotMessageRowToDomain,
  mapDomainProfileToInsert,
  mapJobRowToDomain,
  mapMatchRowToDomain,
  mapProfileRowToDomain,
  mapRoadmapStepRowToDomain,
  mapSavedJobRowToDomain,
  mapSwipeRowToDomain,
} from './mappers';
import type { DataService, GetJobsOptions } from './types';

export class SupabaseDataService implements DataService {
  readonly mode = 'supabase' as const;

  private async getCurrentUser() {
    const supabase = createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return { supabase, user };
  }

  async getJobs(options?: GetJobsOptions): Promise<Job[]> {
    const offset = options?.offset ?? 0;
    const limit = options?.limit ?? 50;

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch(`/api/jobs?limit=${limit}&offset=${offset}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const payload = (await res.json()) as { jobs?: Job[] };
          if (Array.isArray(payload.jobs) && payload.jobs.length > 0) {
            return payload.jobs;
          }
        }
      } catch {
        // Fall through to direct query / mock fallback
      }
    }

    const auth = await this.getCurrentUser();
    if (!auth) return getMockJobs();
    const { supabase, user } = auth;

    let swipedIds: string[] = [];
    if (options?.excludeSwiped) {
      const { data: swipes } = await supabase
        .from('swipes')
        .select('job_id')
        .eq('user_id', user.id);
      swipedIds = (swipes ?? []).map((s) => s.job_id);
    }

    let query = supabase
      .from('jobs')
      .select('*')
      .eq('is_active', true)
      .order('posted_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (swipedIds.length > 0 && swipedIds.length <= 200) {
      query = query.not('id', 'in', `(${swipedIds.map((id) => `"${id}"`).join(',')})`);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      const fallback = getMockJobs().filter((j) => !swipedIds.includes(j.id));
      return fallback.slice(offset, offset + limit);
    }

    const mapped = data.map(mapJobRowToDomain);
    if (options?.excludeSwiped && swipedIds.length > 200) {
      const swipedSet = new Set(swipedIds);
      return mapped.filter((j) => !swipedSet.has(j.id));
    }
    return mapped;
  }

  async getJobById(id: string): Promise<Job | null> {
    const auth = await this.getCurrentUser();
    if (!auth) return getMockJobById(id) ?? null;

    const { data, error } = await auth.supabase
      .from('jobs')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) return getMockJobById(id) ?? null;
    return mapJobRowToDomain(data);
  }

  async getProfile(): Promise<UserProfile | null> {
    const auth = await this.getCurrentUser();
    if (!auth) return null;
    const { supabase, user } = auth;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (error) return null;
    if (!data) {
      const starter: UserProfile = {
        id: user.id,
        name:
          (user.user_metadata?.full_name as string | undefined) ||
          user.email?.split('@')[0] ||
          'User',
        email: user.email ?? '',
        headline: '',
        bio: '',
        location: '',
        education: [],
        experience: [],
        skills: [],
        targetRoles: [],
        preferredWorkMode: 'any',
        expectedSalary: { min: 60000, max: 120000, currency: 'USD' },
        links: {},
        onboardingComplete: false,
        profileStrength: 30,
      };
      return this.upsertProfile(starter);
    }

    return mapProfileRowToDomain(data);
  }

  async upsertProfile(profile: UserProfile): Promise<UserProfile> {
    const auth = await this.getCurrentUser();
    if (!auth) {
      throw new Error('You must be signed in to update your profile.');
    }

    const insertRow = mapDomainProfileToInsert({
      ...profile,
      id: auth.user.id,
      email: profile.email || auth.user.email || '',
    });

    const { data, error } = await auth.supabase
      .from('profiles')
      .upsert(insertRow, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) throw error;
    return mapProfileRowToDomain(data);
  }

  async getSwipes(): Promise<SwipeRecord[]> {
    const auth = await this.getCurrentUser();
    if (!auth) return [];
    const { data, error } = await auth.supabase
      .from('swipes')
      .select('*')
      .eq('user_id', auth.user.id)
      .order('created_at', { ascending: true });

    if (error || !data) return [];
    return data.map(mapSwipeRowToDomain);
  }

  async recordSwipe(
    job: Job,
    action: SwipeAction,
    score?: number,
    breakdown?: MatchScoreBreakdown
  ): Promise<void> {
    const auth = await this.getCurrentUser();
    if (!auth) return;
    const { supabase, user } = auth;

    await supabase.from('swipes').upsert(
      {
        user_id: user.id,
        job_id: job.id,
        action,
      },
      { onConflict: 'user_id,job_id' }
    );

    if (action === 'like') {
      const profile = await this.getProfile();
      const matchResult = profile ? calculateMatchScore(profile, job) : null;
      const computedScore = score ?? matchResult?.total ?? 75;
      const computedBreakdown = breakdown ?? matchResult?.breakdown ?? null;
      await supabase.from('matches').upsert(
        {
          user_id: user.id,
          job_id: job.id,
          score: computedScore,
          score_breakdown: computedBreakdown as Json | null,
          status: 'matched',
        },
        { onConflict: 'user_id,job_id' }
      );
    } else if (action === 'save') {
      await supabase.from('saved_jobs').upsert(
        {
          user_id: user.id,
          job_id: job.id,
        },
        { onConflict: 'user_id,job_id' }
      );
    }
  }

  async undoLastSwipe(): Promise<SwipeRecord | null> {
    const auth = await this.getCurrentUser();
    if (!auth) return null;
    const { supabase, user } = auth;

    const { data } = await supabase
      .from('swipes')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!data) return null;
    const record = mapSwipeRowToDomain(data);

    await supabase.from('swipes').delete().eq('id', data.id);
    if (record.action === 'like') {
      await supabase
        .from('matches')
        .delete()
        .eq('user_id', user.id)
        .eq('job_id', record.jobId);
    } else if (record.action === 'save') {
      await supabase
        .from('saved_jobs')
        .delete()
        .eq('user_id', user.id)
        .eq('job_id', record.jobId);
    }

    return record;
  }

  async resetSwipes(): Promise<void> {
    const auth = await this.getCurrentUser();
    if (!auth) return;
    await auth.supabase.from('swipes').delete().eq('user_id', auth.user.id);
  }

  async getMatches(): Promise<Match[]> {
    const auth = await this.getCurrentUser();
    if (!auth) return [];
    const { supabase, user } = auth;

    const { data: matchRows, error } = await supabase
      .from('matches')
      .select('*')
      .eq('user_id', user.id)
      .order('matched_at', { ascending: false });

    if (error || !matchRows || matchRows.length === 0) return [];

    const jobIds = matchRows.map((m) => m.job_id);
    const { data: jobRows } = await supabase
      .from('jobs')
      .select('*')
      .in('id', jobIds);

    const jobsById = new Map<string, Job>(
      (jobRows ?? []).map((j) => [j.id, mapJobRowToDomain(j)])
    );

    const results: Match[] = [];
    for (const row of matchRows) {
      const job = jobsById.get(row.job_id) ?? getMockJobById(row.job_id);
      if (job) {
        results.push(mapMatchRowToDomain(row, job));
      }
    }
    return results;
  }

  async updateMatchStatus(matchId: string, status: MatchStatus): Promise<void> {
    const auth = await this.getCurrentUser();
    if (!auth) return;
    await auth.supabase
      .from('matches')
      .update({ status })
      .eq('id', matchId)
      .eq('user_id', auth.user.id);
  }

  async removeMatch(matchId: string): Promise<void> {
    const auth = await this.getCurrentUser();
    if (!auth) return;
    await auth.supabase
      .from('matches')
      .delete()
      .eq('id', matchId)
      .eq('user_id', auth.user.id);
  }

  async getSavedJobs(): Promise<SavedJob[]> {
    const auth = await this.getCurrentUser();
    if (!auth) return [];
    const { supabase, user } = auth;

    const { data: savedRows, error } = await supabase
      .from('saved_jobs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error || !savedRows || savedRows.length === 0) return [];

    const jobIds = savedRows.map((s) => s.job_id);
    const { data: jobRows } = await supabase
      .from('jobs')
      .select('*')
      .in('id', jobIds);

    const jobsById = new Map<string, Job>(
      (jobRows ?? []).map((j) => [j.id, mapJobRowToDomain(j)])
    );

    const results: SavedJob[] = [];
    for (const row of savedRows) {
      const job = jobsById.get(row.job_id) ?? getMockJobById(row.job_id);
      if (job) {
        results.push(mapSavedJobRowToDomain(row, job));
      }
    }
    return results;
  }

  async removeSavedJob(jobId: string): Promise<void> {
    const auth = await this.getCurrentUser();
    if (!auth) return;
    await auth.supabase
      .from('saved_jobs')
      .delete()
      .eq('user_id', auth.user.id)
      .eq('job_id', jobId);
  }

  async moveSavedToMatches(jobId: string, score?: number): Promise<void> {
    const auth = await this.getCurrentUser();
    if (!auth) return;
    const job = await this.getJobById(jobId);
    if (!job) return;
    const profile = await this.getProfile();
    const matchResult = profile ? calculateMatchScore(profile, job) : null;
    const computedScore = score ?? matchResult?.total ?? 75;

    await auth.supabase.from('matches').upsert(
      {
        user_id: auth.user.id,
        job_id: jobId,
        score: computedScore,
        score_breakdown: (matchResult?.breakdown ?? null) as Json | null,
        status: 'matched',
      },
      { onConflict: 'user_id,job_id' }
    );
    await this.removeSavedJob(jobId);
  }

  async getRoadmap(): Promise<RoadmapStep[]> {
    const auth = await this.getCurrentUser();
    if (!auth) return getMockRoadmap();
    const { supabase, user } = auth;

    const { data, error } = await supabase
      .from('roadmap_steps')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      const seedSteps = getMockRoadmap();
      const rows = seedSteps.map((step, index) => ({
        id: `${user.id.slice(0, 8)}-${step.id}`,
        user_id: user.id,
        title: step.title,
        description: step.description,
        category: step.category,
        status: step.status,
        estimated_weeks: step.estimatedWeeks,
        resources: step.resources as unknown as Json,
        related_skill: step.relatedSkill,
        sort_order: step.sortOrder ?? index,
        proof: (step.proof ?? null) as unknown as Json | null,
      }));
      const { data: inserted } = await supabase
        .from('roadmap_steps')
        .upsert(rows, { onConflict: 'id' })
        .select('*')
        .order('sort_order', { ascending: true });
      return inserted && inserted.length > 0
        ? inserted.map(mapRoadmapStepRowToDomain)
        : seedSteps;
    }

    return data.map(mapRoadmapStepRowToDomain);
  }

  async toggleRoadmapStep(
    stepId: string,
    nextStatus?: RoadmapStepStatus
  ): Promise<RoadmapStep[]> {
    const current = await this.getRoadmap();
    const target = current.find((s) => s.id === stepId);
    if (!target) return current;

    const status: RoadmapStepStatus =
      nextStatus ?? (target.status === 'done' ? 'todo' : 'done');

    const auth = await this.getCurrentUser();
    if (auth) {
      await auth.supabase
        .from('roadmap_steps')
        .update({ status })
        .eq('id', stepId)
        .eq('user_id', auth.user.id);
    }

    return current.map((s) => (s.id === stepId ? { ...s, status } : s));
  }

  async replaceRoadmap(steps: RoadmapStep[]): Promise<RoadmapStep[]> {
    const auth = await this.getCurrentUser();
    if (!auth) return steps;
    const { supabase, user } = auth;

    await supabase.from('roadmap_steps').delete().eq('user_id', user.id);

    if (steps.length === 0) return [];
    const rows = steps.map((step, index) => ({
      id: step.id.startsWith(user.id.slice(0, 8))
        ? step.id
        : `${user.id.slice(0, 8)}-${step.id}`,
      user_id: user.id,
      title: step.title,
      description: step.description,
      category: step.category,
      status: step.status,
      estimated_weeks: step.estimatedWeeks,
      resources: step.resources as unknown as Json,
      related_skill: step.relatedSkill,
      sort_order: step.sortOrder ?? index,
      proof: (step.proof ?? null) as unknown as Json | null,
    }));

    const { data, error } = await supabase
      .from('roadmap_steps')
      .upsert(rows, { onConflict: 'id' })
      .select('*')
      .order('sort_order', { ascending: true });

    if (error || !data) return steps;
    return data.map(mapRoadmapStepRowToDomain);
  }

  async updateRoadmapStepProof(
    stepId: string,
    proof: ProofOfSkill
  ): Promise<void> {
    const auth = await this.getCurrentUser();
    if (!auth) return;
    await auth.supabase
      .from('roadmap_steps')
      .update({ proof: proof as unknown as Json })
      .eq('id', stepId)
      .eq('user_id', auth.user.id);
  }

  async getReadiness(): Promise<ReadinessReport> {
    return getMockReadiness();
  }

  async getCopilotMessages(): Promise<CopilotMessage[]> {
    const auth = await this.getCurrentUser();
    if (!auth) return [];
    const { data, error } = await auth.supabase
      .from('copilot_messages')
      .select('*')
      .eq('user_id', auth.user.id)
      .order('created_at', { ascending: true });

    if (error || !data) return [];
    return data.map(mapCopilotMessageRowToDomain);
  }

  async saveCopilotMessage(
    message: Omit<CopilotMessage, 'id' | 'createdAt'>
  ): Promise<CopilotMessage> {
    const auth = await this.getCurrentUser();
    if (!auth) {
      return {
        ...message,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
      };
    }

    const { data, error } = await auth.supabase
      .from('copilot_messages')
      .insert({
        user_id: auth.user.id,
        role: message.role,
        content: message.content,
        context: (message.context ?? null) as Json | null,
      })
      .select('*')
      .single();

    if (error || !data) {
      return {
        ...message,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
      };
    }
    return mapCopilotMessageRowToDomain(data);
  }

  async clearCopilotMessages(): Promise<void> {
    const auth = await this.getCurrentUser();
    if (!auth) return;
    await auth.supabase
      .from('copilot_messages')
      .delete()
      .eq('user_id', auth.user.id);
  }

  async uploadResume(
    file: File
  ): Promise<{ url: string; fileName: string }> {
    const auth = await this.getCurrentUser();
    if (!auth) {
      throw new Error('You must be signed in to upload a resume.');
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${auth.user.id}/${Date.now()}-${safeName}`;

    const { error } = await auth.supabase.storage
      .from('resumes')
      .upload(path, file, { upsert: true });

    if (error) throw error;

    const { data: signed } = await auth.supabase.storage
      .from('resumes')
      .createSignedUrl(path, 60 * 60 * 24 * 7);

    return {
      url: signed?.signedUrl ?? path,
      fileName: file.name,
    };
  }

  async signOut(): Promise<void> {
    const supabase = createClient();
    await supabase.auth.signOut();
  }
}
