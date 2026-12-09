/**
 * Seed script: loads mock jobs and a demo profile into Supabase.
 * Usage: npm run seed (requires .env.local with NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import type { Database, Json } from '../types/database';
import { getJobs, getProfile, getRoadmap } from '../lib/mockData';
import {
  mapDomainJobToInsert,
  mapDomainProfileToInsert,
} from '../lib/data/mappers';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env.local'
    );
  }

  const supabase = createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Seed jobs
  const jobs = getJobs();
  const jobRows = jobs.map((job) => mapDomainJobToInsert(job));
  const { error: jobsError } = await supabase
    .from('jobs')
    .upsert(jobRows, { onConflict: 'source,source_id' });

  if (jobsError) {
    throw new Error(`Failed to seed jobs: ${jobsError.message}`);
  }
  console.log(`Seeded ${jobRows.length} jobs.`);

  // 2. Seed demo user + profile + roadmap
  const demoEmail = process.env.DEMO_USER_EMAIL || 'demo@swipehire.app';
  const demoPassword = process.env.DEMO_USER_PASSWORD || 'SwipeHireDemo123!';

  const { data: usersData, error: listError } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listError) {
    throw new Error(`Failed to list auth users: ${listError.message}`);
  }

  let demoUserId = usersData.users.find((u) => u.email === demoEmail)?.id;

  if (!demoUserId) {
    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email: demoEmail,
        password: demoPassword,
        email_confirm: true,
        user_metadata: { full_name: getProfile().name },
      });
    if (createErr || !created.user) {
      throw new Error(
        `Failed to create demo user: ${createErr?.message ?? 'unknown error'}`
      );
    }
    demoUserId = created.user.id;
    console.log(`Created demo auth user: ${demoEmail}`);
  } else {
    console.log(`Found existing demo auth user: ${demoEmail}`);
  }

  const demoProfile = {
    ...getProfile(),
    id: demoUserId,
    email: demoEmail,
  };
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert(mapDomainProfileToInsert(demoProfile), { onConflict: 'id' });

  if (profileError) {
    throw new Error(`Failed to seed demo profile: ${profileError.message}`);
  }

  const roadmapRows = getRoadmap().map((step, index) => ({
    id: `${demoUserId.slice(0, 8)}-${step.id}`,
    user_id: demoUserId,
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

  const { error: roadmapError } = await supabase
    .from('roadmap_steps')
    .upsert(roadmapRows, { onConflict: 'id' });

  if (roadmapError) {
    throw new Error(`Failed to seed demo roadmap: ${roadmapError.message}`);
  }

  console.log(
    `Seeded demo profile and ${roadmapRows.length} roadmap steps for ${demoEmail}.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
