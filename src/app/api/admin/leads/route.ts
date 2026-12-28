import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const siteId = Number(req.nextUrl.searchParams.get('siteId')) || 1;
  const items = getDb()
    .prepare('SELECT * FROM leads WHERE site_id = ? ORDER BY id DESC LIMIT 200')
    .all(siteId);
  return NextResponse.json({ items });
}

export async function PUT(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as { id: number; status: string };
  if (!['new', 'contacted', 'booked', 'archived'].includes(body.status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }
  getDb().prepare('UPDATE leads SET status = ? WHERE id = ?').run(body.status, body.id);
  return NextResponse.json({ ok: true });
}
