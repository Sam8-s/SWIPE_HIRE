import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { getDataMode } from '@/lib/data';

export async function DELETE() {
  if (getDataMode() === 'mock') {
    return NextResponse.json({ ok: true, mode: 'mock' });
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();

  try {
    // 1. Delete user's uploaded resume files from private Storage bucket
    const { data: files } = await admin.storage
      .from('resumes')
      .list(user.id, { limit: 100 });
    if (files && files.length > 0) {
      const paths = files.map((f) => `${user.id}/${f.name}`);
      await admin.storage.from('resumes').remove(paths);
    }

    // 2. Delete user-owned database rows
    await Promise.all([
      admin.from('copilot_messages').delete().eq('user_id', user.id),
      admin.from('roadmap_steps').delete().eq('user_id', user.id),
      admin.from('saved_jobs').delete().eq('user_id', user.id),
      admin.from('matches').delete().eq('user_id', user.id),
      admin.from('swipes').delete().eq('user_id', user.id),
      admin.from('profiles').delete().eq('id', user.id),
    ]);

    // 3. Delete Supabase Auth user
    const { error: deleteErr } = await admin.auth.admin.deleteUser(user.id);
    if (deleteErr) {
      throw new Error(deleteErr.message);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Account deletion failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
