import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getDb();
    const sites = (db.prepare('SELECT COUNT(*) as c FROM sites').get() as { c: number }).c;
    const pages = (db.prepare('SELECT COUNT(*) as c FROM pages').get() as { c: number }).c;
    const blogs = (db.prepare("SELECT COUNT(*) as c FROM blog_posts WHERE status = 'published'").get() as { c: number }).c;
    return NextResponse.json({
      status: 'ok',
      sites,
      pages,
      blogs,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { status: 'error', message: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
