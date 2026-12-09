import { createClient } from '@supabase/supabase-js';
import type { Database, Json } from '../../types/database';
import { mapDomainJobToInsert } from '../data/mappers';
import type { NormalizedIngestedJob } from './normalizer';
import { fetchArbeitnowJobs } from './providers/arbeitnow';
import { fetchJobicyJobs } from './providers/jobicy';
import { fetchMuseJobs } from './providers/muse';
import { fetchRemotiveJobs } from './providers/remotive';

export interface ProviderIngestResult {
  provider: string;
  fetched: number;
  inserted: number;
  updated: number;
  skipped: boolean;
  error?: string;
}

export interface IngestionSummary {
  startedAt: string;
  finishedAt: string;
  results: ProviderIngestResult[];
  deactivatedCount: number;
}

interface ProviderConfig {
  name: 'arbeitnow' | 'remotive' | 'jobicy' | 'muse';
  cooldownHours?: number;
  fetcher: () => Promise<NormalizedIngestedJob[]>;
}

const PROVIDERS: ProviderConfig[] = [
  { name: 'arbeitnow', fetcher: () => fetchArbeitnowJobs(3) },
  // Remotive asks for <= 4 calls/day; skip if already fetched successfully within 5.5 hours
  { name: 'remotive', cooldownHours: 5.5, fetcher: () => fetchRemotiveJobs(100) },
  { name: 'jobicy', fetcher: () => fetchJobicyJobs(50) },
  { name: 'muse', fetcher: () => fetchMuseJobs(3) },
];

export async function runIngestion(options?: {
  forceRemotive?: boolean;
}): Promise<IngestionSummary> {
  if (typeof window !== 'undefined') {
    throw new Error('runIngestion must only run on the server');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY'
    );
  }

  const supabase = createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const startedAt = new Date().toISOString();
  const seenHashes = new Set<string>();

  // Load recent active hashes so cross-provider duplicates are skipped cleanly
  const { data: existingHashRows } = await supabase
    .from('jobs')
    .select('dedup_hash, source')
    .eq('is_active', true)
    .not('dedup_hash', 'is', null)
    .limit(5000);

  const existingHashToSource = new Map<string, string>();
  for (const row of existingHashRows ?? []) {
    if (row.dedup_hash) {
      existingHashToSource.set(row.dedup_hash, row.source);
    }
  }

  const results: ProviderIngestResult[] = [];

  for (const provider of PROVIDERS) {
    const runStart = new Date().toISOString();
    let fetched = 0;
    let inserted = 0;
    let updated = 0;
    let skipped = false;
    let errorMsg: string | undefined;

    try {
      if (provider.cooldownHours && !(options?.forceRemotive && provider.name === 'remotive')) {
        const cutoff = new Date(
          Date.now() - provider.cooldownHours * 3600 * 1000
        ).toISOString();
        const { data: recentRun } = await supabase
          .from('ingestion_runs')
          .select('id, finished_at')
          .eq('provider', provider.name)
          .is('error', null)
          .gte('started_at', cutoff)
          .limit(1)
          .maybeSingle();

        if (recentRun) {
          skipped = true;
          results.push({
            provider: provider.name,
            fetched: 0,
            inserted: 0,
            updated: 0,
            skipped: true,
          });
          continue;
        }
      }

      const items = await provider.fetcher();
      fetched = items.length;

      // De-duplicate within the batch and against other providers' active listings
      const uniqueItems: NormalizedIngestedJob[] = [];
      const localIds = new Set<string>();

      for (const item of items) {
        const key = `${item.job.source}:${item.job.sourceId}`;
        if (localIds.has(key)) continue;
        localIds.add(key);

        const existingSource = existingHashToSource.get(item.dedupHash);
        if (existingSource && existingSource !== provider.name) {
          continue;
        }
        if (seenHashes.has(item.dedupHash)) {
          continue;
        }

        seenHashes.add(item.dedupHash);
        existingHashToSource.set(item.dedupHash, provider.name);
        uniqueItems.push(item);
      }

      if (uniqueItems.length > 0) {
        const sourceIds = uniqueItems
          .map((u) => u.job.sourceId)
          .filter((id): id is string => Boolean(id));

        const { data: existingRows } = await supabase
          .from('jobs')
          .select('source_id')
          .eq('source', provider.name)
          .in('source_id', sourceIds);

        const existingSet = new Set(
          (existingRows ?? []).map((r) => r.source_id)
        );
        for (const u of uniqueItems) {
          if (u.job.sourceId && existingSet.has(u.job.sourceId)) {
            updated += 1;
          } else {
            inserted += 1;
          }
        }

        const nowIso = new Date().toISOString();
        const rowsToUpsert = uniqueItems.map((item) => ({
          ...mapDomainJobToInsert(item.job, item.dedupHash),
          fetched_at: nowIso,
          last_seen_at: nowIso,
          is_active: true,
          raw: item.raw as unknown as Json,
        }));

        // Chunk upserts into batches of 50
        for (let i = 0; i < rowsToUpsert.length; i += 50) {
          const chunk = rowsToUpsert.slice(i, i + 50);
          const { error: upsertErr } = await supabase
            .from('jobs')
            .upsert(chunk, { onConflict: 'source,source_id' });
          if (upsertErr) {
            throw new Error(upsertErr.message);
          }
        }
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : String(err);
    }

    const runFinish = new Date().toISOString();
    await supabase.from('ingestion_runs').insert({
      provider: provider.name,
      started_at: runStart,
      finished_at: runFinish,
      fetched,
      inserted,
      updated,
      error: errorMsg ?? null,
    });

    if (errorMsg) {
      const { data: recentRuns } = await supabase
        .from('ingestion_runs')
        .select('error, started_at')
        .eq('provider', provider.name)
        .order('started_at', { ascending: false })
        .limit(3);

      const consecutiveFailures = (recentRuns ?? []).filter(
        (r) => r.error != null
      ).length;

      if (consecutiveFailures >= 3) {
        console.error(
          `[ALERT][INGESTION_FAILURE] Provider "${provider.name}" has failed ${consecutiveFailures} consecutive runs. Latest error: ${errorMsg}`
        );
      }
    }

    results.push({
      provider: provider.name,
      fetched,
      inserted,
      updated,
      skipped,
      error: errorMsg,
    });
  }

  // Mark jobs not seen in 30 days as inactive (never delete jobs)
  const staleCutoff = new Date(
    Date.now() - 30 * 24 * 3600 * 1000
  ).toISOString();
  const { data: deactivatedRows } = await supabase
    .from('jobs')
    .update({ is_active: false })
    .eq('is_active', true)
    .neq('source', 'mock')
    .lt('last_seen_at', staleCutoff)
    .select('id');

  return {
    startedAt,
    finishedAt: new Date().toISOString(),
    results,
    deactivatedCount: deactivatedRows?.length ?? 0,
  };
}
