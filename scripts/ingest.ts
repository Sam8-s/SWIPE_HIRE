/**
 * Manual job ingestion runner: `npm run ingest`
 * Fetches live listings from Arbeitnow, Remotive, Jobicy, and The Muse into Supabase.
 */
import fs from 'node:fs';
import path from 'node:path';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    console.warn('Warning: .env.local not found at', envPath);
    return;
  }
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
    process.env[key] = value;
  }
}

async function main() {
  // 1. Load .env.local BEFORE importing Supabase/ingestion modules
  loadEnvLocal();

  // 2. Quick sanity check (only prints the prefix, never the full key)
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  console.log('Supabase URL:', url);
  console.log('Service key prefix:', key ? `${key.slice(0, 12)}... (len ${key.length})` : 'MISSING');

  // 3. Dynamically import after env vars are loaded
  const { runIngestion } = await import('../lib/jobs/ingest');

  const forceRemotive = process.argv.includes('--force-remotive');
  console.log('Starting live job ingestion...');
  const summary = await runIngestion({ forceRemotive });
  console.table(summary.results);
  console.log(`Deactivated stale jobs (>30d unseen): ${summary.deactivatedCount}`);
}

main().catch((err) => {
  console.error('Ingestion failed:', err);
  process.exit(1);
});