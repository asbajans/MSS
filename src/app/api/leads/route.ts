import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getRequestSite } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { site } = await getRequestSite();
    const body = (await req.json()) as {
      locale?: string;
      source_page?: string;
      full_name?: string;
      phone?: string;
      email?: string;
      country?: string;
      doctor_slug?: string;
      preferred_date?: string;
      treatment_interest?: string;
      message?: string;
      kvkk_accepted?: boolean;
    };

    const fullName = String(body.full_name || '').trim();
    const phone = String(body.phone || '').trim();
    if (fullName.length < 2 || phone.length < 6) {
      return NextResponse.json({ error: 'Ad soyad ve telefon numarası zorunludur.' }, { status: 400 });
    }
    if (body.kvkk_accepted === false) {
      return NextResponse.json({ error: 'KVKK bilgilendirmesi onaylanmalıdır.' }, { status: 400 });
    }

    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO leads (
          site_id, locale, source_page, full_name, phone, email, country,
          doctor_slug, preferred_date, treatment_interest, message, kvkk_accepted, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`
      )
      .run(
        site.id,
        String(body.locale || 'tr').slice(0, 5),
        String(body.source_page || '').slice(0, 200),
        fullName.slice(0, 120),
        phone.slice(0, 40),
        String(body.email || '').trim().slice(0, 120),
        String(body.country || '').trim().slice(0, 80),
        String(body.doctor_slug || '').trim().slice(0, 80),
        String(body.preferred_date || '').trim().slice(0, 40),
        String(body.treatment_interest || '').trim().slice(0, 120),
        String(body.message || '').trim().slice(0, 1500),
        1
      );

    return NextResponse.json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
