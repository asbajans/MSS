import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getDb } from '@/lib/db';
import { getRequestSite, safeDecodePath } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function CatchAllRedirectPage({
  params,
}: {
  params: Promise<{ catchall: string[] }>;
}) {
  const { catchall } = await params;
  const decodedPath = '/' + (catchall || []).map((s) => safeDecodePath(s)).join('/');
  const { site } = await getRequestSite();
  const db = getDb();

  const rule = db
    .prepare('SELECT id, target_path, status_code FROM redirects WHERE site_id = ? AND source_path = ?')
    .get(site.id, decodedPath) as { id: number; target_path: string; status_code: number } | undefined;

  if (rule) {
    db.prepare('UPDATE redirects SET hits = hits + 1 WHERE id = ?').run(rule.id);
    if (rule.status_code === 301) {
      permanentRedirect(rule.target_path);
    }
    redirect(rule.target_path);
  }

  notFound();
}
