import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { listEditableFields } from '@/lib/texts';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

const LOCALES = ['tr', 'en', 'de', 'ar'];

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const sp = req.nextUrl.searchParams;
  const siteId = Number(sp.get('siteId')) || 1;
  const locale = (sp.get('locale') || 'tr') as Locale;
  const group = sp.get('group') === 'ui' ? 'ui' : 'home';
  if (!LOCALES.includes(locale)) return NextResponse.json({ error: 'Invalid locale' }, { status: 400 });
  return NextResponse.json({ fields: listEditableFields(siteId, locale, group) });
}

// Body: { site_id, locale, group, values: { key: value } } — empty value resets to default
export async function PUT(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    site_id: number;
    locale: string;
    group: 'home' | 'ui';
    values: Record<string, string>;
  };
  if (!LOCALES.includes(body.locale) || (body.group !== 'home' && body.group !== 'ui')) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }
  const db = getDb();
  const up = db.prepare(
    `INSERT INTO site_texts (site_id, locale, key, value) VALUES (?, ?, ?, ?)
     ON CONFLICT(site_id, locale, key) DO UPDATE SET value = excluded.value`
  );
  const del = db.prepare('DELETE FROM site_texts WHERE site_id = ? AND locale = ? AND key = ?');
  const tx = db.transaction(() => {
    for (const [k, v] of Object.entries(body.values || {})) {
      const key = `${body.group}:${k}`;
      if (String(v).trim() === '') del.run(body.site_id, body.locale, key);
      else up.run(body.site_id, body.locale, key, String(v));
    }
  });
  tx();
  return NextResponse.json({ ok: true });
}
