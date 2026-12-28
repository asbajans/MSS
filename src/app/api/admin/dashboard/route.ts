import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const siteId = Number(req.nextUrl.searchParams.get('siteId')) || 1;
  const db = getDb();

  const pages = (db.prepare('SELECT COUNT(*) as c FROM pages WHERE site_id = ?').get(siteId) as { c: number }).c;
  const blogs = (
    db.prepare("SELECT COUNT(*) as c FROM blog_posts WHERE site_id = ? AND status = 'published'").get(siteId) as { c: number }
  ).c;
  const aiBlogs = (
    db.prepare('SELECT COUNT(*) as c FROM blog_posts WHERE site_id = ? AND is_ai_generated = 1').get(siteId) as { c: number }
  ).c;
  const avgSeoPage = (
    db.prepare('SELECT COALESCE(AVG(seo_score), 0) as a FROM pages WHERE site_id = ?').get(siteId) as { a: number }
  ).a;
  const avgSeoBlog = (
    db.prepare('SELECT COALESCE(AVG(seo_score), 0) as a FROM blog_posts WHERE site_id = ?').get(siteId) as { a: number }
  ).a;
  const pendingTopics = (
    db.prepare("SELECT COUNT(*) as c FROM content_topics WHERE site_id = ? AND status = 'pending'").get(siteId) as { c: number }
  ).c;
  const newLeads = (
    db.prepare("SELECT COUNT(*) as c FROM leads WHERE site_id = ? AND status = 'new'").get(siteId) as { c: number }
  ).c;
  const totalLeads = (db.prepare('SELECT COUNT(*) as c FROM leads WHERE site_id = ?').get(siteId) as { c: number }).c;
  const indexingEvents = (
    db.prepare('SELECT COUNT(*) as c FROM indexing_logs WHERE site_id = ?').get(siteId) as { c: number }
  ).c;
  const recentRuns = db
    .prepare('SELECT * FROM cron_runs WHERE site_id = ? ORDER BY id DESC LIMIT 10')
    .all(siteId);
  const recentIndexing = db
    .prepare('SELECT * FROM indexing_logs WHERE site_id = ? ORDER BY id DESC LIMIT 10')
    .all(siteId);

  return NextResponse.json({
    stats: {
      pages,
      blogs,
      aiBlogs,
      avgSeoScore: Math.round((avgSeoPage * pages + avgSeoBlog * blogs) / Math.max(1, pages + blogs)),
      pendingTopics,
      newLeads,
      totalLeads,
      indexingEvents,
    },
    recentRuns,
    recentIndexing,
  });
}
