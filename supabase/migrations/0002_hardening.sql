-- Phase 10: Server-side paginated unswiped job query (excludes swiped jobs in SQL)

create or replace function public.get_unswiped_jobs(
  p_user_id uuid,
  p_limit integer default 50,
  p_offset integer default 0,
  p_work_mode text default null,
  p_experience_level text default null
)
returns setof public.jobs
language sql
stable
security invoker
set search_path = public
as $$
  select j.*
  from public.jobs j
  where j.is_active = true
    and (p_work_mode is null or p_work_mode = 'any' or j.work_mode = p_work_mode)
    and (p_experience_level is null or p_experience_level = 'all' or j.experience_level = p_experience_level)
    and not exists (
      select 1
      from public.swipes s
      where s.user_id = p_user_id
        and s.job_id = j.id
    )
  order by j.posted_at desc
  limit greatest(1, least(p_limit, 100))
  offset greatest(0, p_offset);
$$;
