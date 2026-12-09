import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { mapJobRowToDomain, mapProfileRowToDomain } from '@/lib/data/mappers';
import { getJobs as getMockJobs, getProfile as getMockProfile } from '@/lib/mockData';
import { sortJobsByScore } from '@/lib/matchScore';
import type { Job, UserProfile } from '@/types';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const limitParam = Number(url.searchParams.get('limit') ?? '50');
  const offsetParam = Number(url.searchParams.get('offset') ?? '0');
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 50;
  const offset = Number.isFinite(offsetParam) ? Math.max(offsetParam, 0) : 0;
  const workModeFilter = url.searchParams.get('workMode');
  const levelFilter = url.searchParams.get('experienceLevel');
  const queryText = url.searchParams.get('q')?.trim().toLowerCase();

  try {
    if (process.env.NEXT_PUBLIC_DATA_MODE === 'mock') {
      const profile = getMockProfile();
      const jobs = filterAndScoreJobs(getMockJobs(), profile, {
        workModeFilter,
        levelFilter,
        queryText,
      });
      return NextResponse.json({
        jobs: jobs.slice(offset, offset + limit),
        source: 'mock',
      });
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [{ data: profileRow }, rpcResult] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.rpc('get_unswiped_jobs', {
        p_user_id: user.id,
        p_limit: limit,
        p_offset: offset,
        p_work_mode:
          workModeFilter && workModeFilter !== 'any' ? workModeFilter : null,
        p_experience_level:
          levelFilter && levelFilter !== 'all' ? levelFilter : null,
      }),
    ]);

    const profile = profileRow
      ? mapProfileRowToDomain(profileRow)
      : getMockProfile();

    if (!rpcResult.error && Array.isArray(rpcResult.data) && rpcResult.data.length > 0) {
      const domainJobs = rpcResult.data.map(mapJobRowToDomain);
      const scored = filterAndScoreJobs(domainJobs, profile, {
        workModeFilter,
        levelFilter,
        queryText,
      });
      return NextResponse.json({
        jobs: scored,
        source: 'supabase-rpc',
      });
    }

    const { data: swipeRows } = await supabase
      .from('swipes')
      .select('job_id')
      .eq('user_id', user.id);
    const swipedIds = (swipeRows ?? []).map((s) => s.job_id);

    let dbQuery = supabase
      .from('jobs')
      .select('*')
      .eq('is_active', true)
      .order('posted_at', { ascending: false })
      .range(0, 299);

    if (workModeFilter && workModeFilter !== 'any') {
      dbQuery = dbQuery.eq('work_mode', workModeFilter);
    } else if (
      profile.preferredWorkMode &&
      profile.preferredWorkMode !== 'any'
    ) {
      // Keep remote jobs included alongside preferred work mode
      dbQuery = dbQuery.in(
        'work_mode',
        Array.from(new Set([profile.preferredWorkMode, 'remote']))
      );
    }

    if (levelFilter && levelFilter !== 'all') {
      dbQuery = dbQuery.eq('experience_level', levelFilter);
    }

    const { data: jobRows, error: jobsError } = await dbQuery;

    if (jobsError || !jobRows || jobRows.length === 0) {
      const fallback = filterAndScoreJobs(
        getMockJobs().filter((j) => !swipedIds.includes(j.id)),
        profile,
        { workModeFilter, levelFilter, queryText }
      );
      return NextResponse.json({
        jobs: fallback.slice(offset, offset + limit),
        source: 'mock-fallback',
      });
    }

    const swipedSet = new Set(swipedIds);
    const domainJobs = jobRows
      .filter((r) => !swipedSet.has(r.id))
      .map(mapJobRowToDomain);

    const scored = filterAndScoreJobs(domainJobs, profile, {
      workModeFilter,
      levelFilter,
      queryText,
    });

    if (scored.length === 0) {
      const fallback = filterAndScoreJobs(
        getMockJobs().filter((j) => !swipedSet.has(j.id)),
        profile,
        { workModeFilter, levelFilter, queryText }
      );
      return NextResponse.json({
        jobs: fallback.slice(offset, offset + limit),
        source: 'mock-fallback',
      });
    }

    return NextResponse.json({
      jobs: scored.slice(offset, offset + limit),
      source: 'supabase',
    });
  } catch {
    const profile = getMockProfile();
    const fallback = filterAndScoreJobs(getMockJobs(), profile, {
      workModeFilter,
      levelFilter,
      queryText,
    });
    return NextResponse.json({
      jobs: fallback.slice(offset, offset + limit),
      source: 'mock-fallback',
    });
  }
}

function filterAndScoreJobs(
  jobs: Job[],
  profile: UserProfile,
  filters: {
    workModeFilter?: string | null;
    levelFilter?: string | null;
    queryText?: string;
  }
): Job[] {
  const filtered = jobs.filter((job) => {
    if (
      filters.workModeFilter &&
      filters.workModeFilter !== 'any' &&
      job.workMode !== filters.workModeFilter
    ) {
      return false;
    }
    if (
      filters.levelFilter &&
      filters.levelFilter !== 'all' &&
      job.experienceLevel !== filters.levelFilter
    ) {
      return false;
    }
    if (filters.queryText) {
      const hay = `${job.title} ${job.company} ${job.location} ${job.requiredSkills.join(' ')}`.toLowerCase();
      if (!hay.includes(filters.queryText)) return false;
    }
    return true;
  });

  return sortJobsByScore(profile, filtered);
}
