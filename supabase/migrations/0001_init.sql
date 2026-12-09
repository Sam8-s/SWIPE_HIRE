-- SwipeHire initial schema, RLS policies, triggers, indexes, and private resumes bucket

create extension if not exists pgcrypto;

-- 1. Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  name text not null default '',
  avatar_url text,
  headline text not null default '',
  bio text not null default '',
  location text not null default '',
  skills jsonb not null default '[]'::jsonb,
  education jsonb not null default '[]'::jsonb,
  experience jsonb not null default '[]'::jsonb,
  target_roles text[] not null default '{}',
  preferred_work_mode text not null default 'any'
    check (preferred_work_mode in ('remote', 'hybrid', 'onsite', 'any')),
  expected_salary jsonb not null default '{"min":60000,"max":120000,"currency":"USD"}'::jsonb,
  links jsonb not null default '{}'::jsonb,
  current_situation text,
  years_experience integer not null default 0,
  resume_url text,
  resume_file_name text,
  onboarding_complete boolean not null default false,
  profile_strength integer not null default 30,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Jobs (populated by seed script and live ingestion cron)
create table if not exists public.jobs (
  id text primary key default gen_random_uuid()::text,
  source text not null default 'mock',
  source_id text not null,
  dedup_hash text,
  title text not null,
  company text not null,
  company_logo_url text,
  location text not null default 'Remote',
  country text,
  work_mode text not null default 'remote'
    check (work_mode in ('remote', 'hybrid', 'onsite')),
  employment_type text not null default 'full-time',
  salary_min integer,
  salary_max integer,
  currency text not null default 'USD',
  description text not null default '',
  responsibilities text[] not null default '{}',
  requirements text[] not null default '{}',
  required_skills text[] not null default '{}',
  nice_to_have_skills text[] not null default '{}',
  tags text[] not null default '{}',
  experience_level text not null default 'entry',
  apply_url text,
  posted_at timestamptz not null default now(),
  fetched_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  is_active boolean not null default true,
  raw jsonb,
  unique (source, source_id)
);

create index if not exists idx_jobs_posted_at_desc on public.jobs (posted_at desc);
create index if not exists idx_jobs_source_source_id on public.jobs (source, source_id);
create index if not exists idx_jobs_required_skills_gin on public.jobs using gin (required_skills);
create index if not exists idx_jobs_dedup_hash on public.jobs (dedup_hash) where dedup_hash is not null;

-- 3. Swipes
create table if not exists public.swipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null references public.jobs(id) on delete cascade,
  action text not null check (action in ('like', 'pass', 'save')),
  created_at timestamptz not null default now(),
  unique (user_id, job_id)
);

create index if not exists idx_swipes_user_created on public.swipes (user_id, created_at desc);

-- 4. Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null references public.jobs(id) on delete cascade,
  score integer not null default 0,
  score_breakdown jsonb,
  status text not null default 'matched'
    check (status in ('matched', 'applied', 'interview', 'offer', 'rejected')),
  matched_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);

create index if not exists idx_matches_user_matched on public.matches (user_id, matched_at desc);

-- 5. Saved Jobs
create table if not exists public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null references public.jobs(id) on delete cascade,
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, job_id)
);

create index if not exists idx_saved_jobs_user_created on public.saved_jobs (user_id, created_at desc);

-- 6. Roadmap Steps
create table if not exists public.roadmap_steps (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default 'skills',
  status text not null default 'todo'
    check (status in ('todo', 'in-progress', 'done')),
  estimated_weeks integer not null default 2,
  resources jsonb not null default '[]'::jsonb,
  related_skill text not null default '',
  sort_order integer not null default 0,
  proof jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_roadmap_steps_user_order on public.roadmap_steps (user_id, sort_order asc);

-- 7. Copilot Messages
create table if not exists public.copilot_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  context jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_copilot_messages_user_created on public.copilot_messages (user_id, created_at asc);

-- 8. Ingestion Runs (written by service role cron/scripts)
create table if not exists public.ingestion_runs (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  fetched integer not null default 0,
  inserted integer not null default 0,
  updated integer not null default 0,
  error text
);

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_matches_updated_at on public.matches;
create trigger trg_matches_updated_at
  before update on public.matches
  for each row execute function public.set_updated_at();

-- Auto-create profile row on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security (enabled on all tables)
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.roadmap_steps enable row level security;
alter table public.copilot_messages enable row level security;
alter table public.ingestion_runs enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);

-- Jobs policies (readable by authenticated users, writable only by service role)
drop policy if exists "jobs_select_authenticated" on public.jobs;
create policy "jobs_select_authenticated" on public.jobs
  for select using (auth.role() = 'authenticated');

-- Swipes policies
drop policy if exists "swipes_select_own" on public.swipes;
create policy "swipes_select_own" on public.swipes
  for select using (auth.uid() = user_id);
drop policy if exists "swipes_insert_own" on public.swipes;
create policy "swipes_insert_own" on public.swipes
  for insert with check (auth.uid() = user_id);
drop policy if exists "swipes_update_own" on public.swipes;
create policy "swipes_update_own" on public.swipes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "swipes_delete_own" on public.swipes;
create policy "swipes_delete_own" on public.swipes
  for delete using (auth.uid() = user_id);

-- Matches policies
drop policy if exists "matches_select_own" on public.matches;
create policy "matches_select_own" on public.matches
  for select using (auth.uid() = user_id);
drop policy if exists "matches_insert_own" on public.matches;
create policy "matches_insert_own" on public.matches
  for insert with check (auth.uid() = user_id);
drop policy if exists "matches_update_own" on public.matches;
create policy "matches_update_own" on public.matches
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "matches_delete_own" on public.matches;
create policy "matches_delete_own" on public.matches
  for delete using (auth.uid() = user_id);

-- Saved jobs policies
drop policy if exists "saved_jobs_select_own" on public.saved_jobs;
create policy "saved_jobs_select_own" on public.saved_jobs
  for select using (auth.uid() = user_id);
drop policy if exists "saved_jobs_insert_own" on public.saved_jobs;
create policy "saved_jobs_insert_own" on public.saved_jobs
  for insert with check (auth.uid() = user_id);
drop policy if exists "saved_jobs_update_own" on public.saved_jobs;
create policy "saved_jobs_update_own" on public.saved_jobs
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "saved_jobs_delete_own" on public.saved_jobs;
create policy "saved_jobs_delete_own" on public.saved_jobs
  for delete using (auth.uid() = user_id);

-- Roadmap steps policies
drop policy if exists "roadmap_steps_select_own" on public.roadmap_steps;
create policy "roadmap_steps_select_own" on public.roadmap_steps
  for select using (auth.uid() = user_id);
drop policy if exists "roadmap_steps_insert_own" on public.roadmap_steps;
create policy "roadmap_steps_insert_own" on public.roadmap_steps
  for insert with check (auth.uid() = user_id);
drop policy if exists "roadmap_steps_update_own" on public.roadmap_steps;
create policy "roadmap_steps_update_own" on public.roadmap_steps
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "roadmap_steps_delete_own" on public.roadmap_steps;
create policy "roadmap_steps_delete_own" on public.roadmap_steps
  for delete using (auth.uid() = user_id);

-- Copilot messages policies
drop policy if exists "copilot_messages_select_own" on public.copilot_messages;
create policy "copilot_messages_select_own" on public.copilot_messages
  for select using (auth.uid() = user_id);
drop policy if exists "copilot_messages_insert_own" on public.copilot_messages;
create policy "copilot_messages_insert_own" on public.copilot_messages
  for insert with check (auth.uid() = user_id);
drop policy if exists "copilot_messages_update_own" on public.copilot_messages;
create policy "copilot_messages_update_own" on public.copilot_messages
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "copilot_messages_delete_own" on public.copilot_messages;
create policy "copilot_messages_delete_own" on public.copilot_messages
  for delete using (auth.uid() = user_id);

-- Private resumes storage bucket
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

drop policy if exists "resumes_select_own" on storage.objects;
create policy "resumes_select_own" on storage.objects
  for select using (
    bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "resumes_insert_own" on storage.objects;
create policy "resumes_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "resumes_update_own" on storage.objects;
create policy "resumes_update_own" on storage.objects
  for update using (
    bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "resumes_delete_own" on storage.objects;
create policy "resumes_delete_own" on storage.objects
  for delete using (
    bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text
  );
