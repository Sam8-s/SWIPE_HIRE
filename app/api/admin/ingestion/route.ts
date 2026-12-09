import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { getDataMode } from '@/lib/data';

export async function GET() {
  if (getDataMode() === 'mock') {
    return NextResponse.json({
      mode: 'mock',
      runs: [
        {
          id: 'demo-1',
          provider: 'arbeitnow',
          started_at: new Date().toISOString(),
          finished_at: new Date().toISOString(),
          fetched: 100,
          inserted: 100,
          updated: 0,
          error: null,
        },
        {
          id: 'demo-2',
          provider: 'remotive',
          started_at: new Date().toISOString(),
          finished_at: new Date().toISOString(),
          fetched: 85,
          inserted: 80,
          updated: 5,
          error: null,
        },
      ],
      alerts: [],
    });
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (adminEmail && user.email?.toLowerCase() !== adminEmail) {
    return NextResponse.json({ error: 'Forbidden: owner only' }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: runs, error } = await admin
    .from('ingestion_runs')
    .select('*')
    .order('started_at', { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const byProvider = new Map<string, typeof runs>();
  for (const r of runs ?? []) {
    const list = byProvider.get(r.provider) ?? [];
    list.push(r);
    byProvider.set(r.provider, list);
  }

  const alerts: Array<{ provider: string; consecutiveFailures: number; latestError: string }> = [];
  Array.from(byProvider.entries()).forEach(([provider, list]) => {
    let streak = 0;
    for (const run of list) {
      if (run.error) streak += 1;
      else break;
    }
    if (streak >= 3) {
      alerts.push({
        provider,
        consecutiveFailures: streak,
        latestError: list[0]?.error ?? 'Unknown error',
      });
    }
  });

  return NextResponse.json({
    mode: 'supabase',
    runs: runs ?? [],
    alerts,
  });
}
