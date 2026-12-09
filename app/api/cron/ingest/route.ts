import { NextResponse } from 'next/server';
import { runIngestion } from '@/lib/jobs/ingest';

export const maxDuration = 60;

// Protected ingestion endpoint triggered by GitHub Actions or Vercel Cron.
// Vercel Cron alternative: add a vercel.json with path "/api/cron/ingest" and schedule "0 */6 * * *";
// Vercel automatically sends Authorization: Bearer <CRON_SECRET>.
async function handleIngest(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json(
      { error: 'CRON_SECRET is not configured on the server' },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const summary = await runIngestion();
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ingestion failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handleIngest(request);
}

export async function POST(request: Request) {
  return handleIngest(request);
}
