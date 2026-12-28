import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { discoverNewTopics, generateAndPublishTopic } from '@/lib/ai-generator';
import type { Site } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as { site_id: number; topic_id?: number; action?: 'generate' | 'discover'; count?: number };
    const db = getDb();
    const site = db.prepare('SELECT * FROM sites WHERE id = ?').get(body.site_id) as Site | undefined;
    if (!site) return NextResponse.json({ error: 'Site not found' }, { status: 404 });

    if (body.action === 'discover') {
      const added = await discoverNewTopics(site, body.count || 15);
      return NextResponse.json({ ok: true, added });
    }

    const runInfo = db
      .prepare("INSERT INTO cron_runs (site_id, job_type, status, summary) VALUES (?, 'manual_publish', 'running', 'Manual trigger')")
      .run(site.id);
    const runId = Number(runInfo.lastInsertRowid);

    try {
      const result = await generateAndPublishTopic(site, body.topic_id);
      const summary = `Published ${result.publishedUrls.length} URLs (${result.translationGroup}) + ${result.indexingCount} indexing events.`;
      db.prepare("UPDATE cron_runs SET status='success', summary=?, finished_at=datetime('now') WHERE id=?").run(
        summary,
        runId
      );
      return NextResponse.json({ ok: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      db.prepare("UPDATE cron_runs SET status='error', summary=?, finished_at=datetime('now') WHERE id=?").run(
        msg.slice(0, 500),
        runId
      );
      throw err;
    }
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Generation failed' }, { status: 400 });
  }
}
