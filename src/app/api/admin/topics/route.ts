import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const siteId = Number(req.nextUrl.searchParams.get('siteId')) || 1;
  const items = getDb()
    .prepare('SELECT * FROM content_topics WHERE site_id = ? ORDER BY CASE status WHEN \'pending\' THEN 1 WHEN \'processing\' THEN 2 WHEN \'failed\' THEN 3 ELSE 4 END, priority DESC, id ASC')
    .all(siteId);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    site_id: number;
    topic_tr?: string;
    primary_keyword?: string;
    category?: string;
    priority?: number;
    bulk_text?: string;
  };
  const db = getDb();
  const ins = db.prepare(
    `INSERT INTO content_topics (site_id, topic_tr, primary_keyword, category, priority, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`
  );

  let added = 0;
  if (body.bulk_text) {
    const lines = body.bulk_text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 6);
    for (const line of lines) {
      ins.run(body.site_id, line, line, body.category || 'genel', Number(body.priority) || 60);
      added++;
    }
  } else if (body.topic_tr && body.topic_tr.trim().length >= 5) {
    ins.run(
      body.site_id,
      body.topic_tr.trim(),
      (body.primary_keyword || body.topic_tr).trim(),
      body.category || 'genel',
      Number(body.priority) || 60
    );
    added = 1;
  }

  return NextResponse.json({ ok: true, added }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  getDb().prepare('DELETE FROM content_topics WHERE id = ?').run(id);
  return NextResponse.json({ ok: true });
}
