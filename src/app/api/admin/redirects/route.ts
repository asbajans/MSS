import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const siteId = Number(req.nextUrl.searchParams.get('siteId')) || 1;
  const items = getDb()
    .prepare('SELECT * FROM redirects WHERE site_id = ? ORDER BY id DESC')
    .all(siteId);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as {
      site_id: number;
      source_path: string;
      target_path: string;
      status_code?: number;
    };
    const src = String(body.source_path || '').trim();
    const dst = String(body.target_path || '').trim();
    if (!src.startsWith('/') || !dst) {
      return NextResponse.json({ error: 'Kaynak yol "/" ile başlamalı ve hedef boş olmamalıdır.' }, { status: 400 });
    }
    const info = getDb()
      .prepare('INSERT INTO redirects (site_id, source_path, target_path, status_code) VALUES (?, ?, ?, ?)')
      .run(body.site_id, src.replace(/\/+$/, '') || '/', dst, body.status_code === 302 ? 302 : 301);
    return NextResponse.json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Redirect error' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  getDb().prepare('DELETE FROM redirects WHERE id = ?').run(id);
  return NextResponse.json({ ok: true });
}
