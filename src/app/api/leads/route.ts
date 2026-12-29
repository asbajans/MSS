import { NextRequest, NextResponse } from 'next/server';
import { getDb, parseSeoSettings } from '@/lib/db';
import { getRequestSite } from '@/lib/site';
import { forwardLeadToCrm, type CrmAttribution } from '@/lib/crm';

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
      tracking?: CrmAttribution;
    };

    const fullName = String(body.full_name || '').trim();
    const phone = String(body.phone || '').trim();
    if (fullName.length < 2 || phone.length < 6) {
      return NextResponse.json({ error: 'Ad soyad ve telefon numarası zorunludur.' }, { status: 400 });
    }
    if (body.kvkk_accepted === false) {
      return NextResponse.json({ error: 'KVKK bilgilendirmesi onaylanmalıdır.' }, { status: 400 });
    }

    const locale = String(body.locale || 'tr').slice(0, 5);
    const sourcePage = String(body.source_page || '').slice(0, 200);
    const email = String(body.email || '').trim().slice(0, 120);
    const country = String(body.country || '').trim().slice(0, 80);
    const doctorSlug = String(body.doctor_slug || '').trim().slice(0, 80);
    const preferredDate = String(body.preferred_date || '').trim().slice(0, 40);
    const treatmentInterest = String(body.treatment_interest || '').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 1500);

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
        locale,
        sourcePage,
        fullName.slice(0, 120),
        phone.slice(0, 40),
        email,
        country,
        doctorSlug,
        preferredDate,
        treatmentInterest,
        message,
        1
      );

    const leadId = Number(info.lastInsertRowid);

    // Forward to Saatçi CRM (non-blocking for local lead retention)
    const seoSettings = parseSeoSettings(site);
    const crmFormUrl =
      seoSettings.crmFormUrl !== undefined
        ? seoSettings.crmFormUrl
        : process.env.CRM_FORM_URL || 'https://saatci.asb.web.tr/f/k55uggEja8pRREPYBGe1cjpV';

    const crmResult = await forwardLeadToCrm(crmFormUrl, {
      fullName,
      phone,
      email,
      country,
      locale,
      sourcePage,
      doctorSlug,
      preferredDate,
      treatmentInterest,
      message,
      tracking: body.tracking,
    });

    db.prepare('UPDATE leads SET crm_status = ?, crm_response = ? WHERE id = ?').run(
      crmResult.status,
      crmResult.detail.slice(0, 500),
      leadId
    );

    return NextResponse.json(
      { ok: true, id: leadId, crmSynced: crmResult.status === 'synced' },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
