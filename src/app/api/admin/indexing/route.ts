import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { dispatchIndexing } from '@/lib/indexing';
import { buildAbsoluteUrl } from '@/lib/site';
import type { Site } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const siteId = Number(req.nextUrl.searchParams.get('siteId')) || 1;
  const items = getDb()
    .prepare('SELECT * FROM indexing_logs WHERE site_id = ? ORDER BY id DESC LIMIT 100')
    .all(siteId);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    site_id: number;
    urls?: string[];
    mode?: 'custom' | 'sitemap_sample' | 'recent_blogs';
    dry_run?: boolean;
  };
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ?').get(body.site_id) as Site | undefined;
  if (!site) return NextResponse.json({ error: 'Site not found' }, { status: 404 });

  const origin = `https://${site.primary_domain}`;
  let targetUrls: string[] = [];

  if (body.mode === 'recent_blogs') {
    const rows = db
      .prepare("SELECT path FROM blog_posts WHERE site_id = ? AND status = 'published' ORDER BY published_at DESC LIMIT 20")
      .all(site.id) as Array<{ path: string }>;
    targetUrls = rows.map((r) => buildAbsoluteUrl(origin, r.path));
  } else if (body.mode === 'sitemap_sample') {
    targetUrls = [`${origin}/tr`, `${origin}/en`, `${origin}/de`, `${origin}/ar`, `${origin}/sitemap.xml`, `${origin}/llms.txt`];
  } else if (Array.isArray(body.urls)) {
    targetUrls = body.urls
      .map((u) => u.trim())
      .filter(Boolean)
      .map((u) => (u.startsWith('http') ? u : buildAbsoluteUrl(origin, u)));
  }

  const results = await dispatchIndexing(site, targetUrls, { dryRun: body.dry_run });
  return NextResponse.json({ ok: true, count: targetUrls.length, results });
}
