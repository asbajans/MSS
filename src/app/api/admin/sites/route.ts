import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { slugifyAscii } from '@/lib/sanitize';
import type { Site, SiteDomain } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const sites = db.prepare('SELECT * FROM sites ORDER BY is_default DESC, id ASC').all() as Site[];
  const domains = db.prepare('SELECT * FROM site_domains ORDER BY id ASC').all() as SiteDomain[];

  return NextResponse.json({
    sites: sites.map((s) => ({
      ...s,
      seo_settings: JSON.parse(s.seo_settings_json || '{}'),
      aliases: domains.filter((d) => d.site_id === s.id),
    })),
  });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as {
      name: string;
      legal_name?: string;
      primary_domain: string;
      brand_primary?: string;
      brand_accent?: string;
      phone_primary?: string;
      email?: string;
      address?: string;
      city?: string;
      district?: string;
      certificate_no?: string;
      clone_from_site_id?: number;
    };

    const primaryDomain = String(body.primary_domain || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    const name = String(body.name || '').trim();
    if (!primaryDomain || !name) {
      return NextResponse.json({ error: 'Domain ve site adı zorunludur.' }, { status: 400 });
    }

    const db = getDb();
    const slug = `${slugifyAscii(name) || 'site'}-${crypto.randomBytes(2).toString('hex')}`;
    const seoSettings = {
      indexnowKey: crypto.randomBytes(16).toString('hex'),
      websubEnabled: true,
      aiProvider: 'gemini',
      aiModel: 'gemini-3.5-flash-lite',
      dailyPublishEnabled: false,
      publishHour: 9,
      publishTimezone: 'Europe/Istanbul',
      autoPublish: true,
    };

    const info = db
      .prepare(
        `INSERT INTO sites (
          slug, name, legal_name, primary_domain, is_default, default_locale, enabled_locales,
          brand_primary, brand_accent, logo_path, phone_primary, email, address, city, district,
          working_hours, certificate_no, seo_settings_json
        ) VALUES (?, ?, ?, ?, 0, 'tr', '["tr","en","de","ar"]', ?, ?, '/images/brand/logo-v2.png', ?, ?, ?, ?, ?, 'Pazartesi–Cumartesi 09:30 – 19:30', ?, ?)`
      )
      .run(
        slug,
        name,
        body.legal_name || name,
        primaryDomain,
        body.brand_primary || '#1B3A4B',
        body.brand_accent || '#0D9488',
        body.phone_primary || '',
        body.email || `info@${primaryDomain.replace(/^www\./, '')}`,
        body.address || 'İstanbul',
        body.city || 'İstanbul',
        body.district || 'Maltepe',
        body.certificate_no || '',
        JSON.stringify(seoSettings)
      );

    const newSiteId = Number(info.lastInsertRowid);

    // Clone base page skeleton if requested so new domain renders immediately
    const cloneId = Number(body.clone_from_site_id) || 0;
    if (cloneId > 0) {
      db.prepare(
        `INSERT INTO pages (
          site_id, locale, page_type, translation_group, path, slug, seo_title, meta_description, h1,
          in_sitemap, cover_image, images_json, word_count, markdown_content, html_content, plain_text, faq_json, seo_score
        )
        SELECT ?, locale, page_type, translation_group, path, slug, seo_title, meta_description, h1,
               in_sitemap, cover_image, images_json, word_count, markdown_content, html_content, plain_text, faq_json, seo_score
        FROM pages WHERE site_id = ?`
      ).run(newSiteId, cloneId);
    }

    return NextResponse.json({ ok: true, id: newSiteId, primary_domain: primaryDomain }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Create site failed' },
      { status: 400 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as {
      id: number;
      name?: string;
      legal_name?: string;
      primary_domain?: string;
      brand_primary?: string;
      brand_accent?: string;
      logo_path?: string;
      phone_primary?: string;
      phone_secondary?: string;
      whatsapp_number?: string;
      email?: string;
      address?: string;
      working_hours?: string;
      certificate_no?: string;
      instagram_url?: string;
      maps_url?: string;
      seo_settings?: Record<string, unknown>;
      add_alias?: string;
      remove_alias_id?: number;
    };

    const db = getDb();
    const existing = db.prepare('SELECT * FROM sites WHERE id = ?').get(body.id) as Site | undefined;
    if (!existing) {
      return NextResponse.json({ error: 'Site not found' }, { status: 404 });
    }

    if (body.add_alias) {
      const alias = body.add_alias.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (alias) {
        db.prepare('INSERT OR IGNORE INTO site_domains (site_id, hostname, redirect_to_primary) VALUES (?, ?, 1)').run(
          existing.id,
          alias
        );
      }
    }
    if (body.remove_alias_id) {
      db.prepare('DELETE FROM site_domains WHERE id = ? AND site_id = ?').run(body.remove_alias_id, existing.id);
    }

    const mergedSeo = body.seo_settings
      ? { ...JSON.parse(existing.seo_settings_json || '{}'), ...body.seo_settings }
      : JSON.parse(existing.seo_settings_json || '{}');

    db.prepare(
      `UPDATE sites SET
        name = ?, legal_name = ?, primary_domain = ?, brand_primary = ?, brand_accent = ?,
        logo_path = ?, phone_primary = ?, phone_secondary = ?, whatsapp_number = ?,
        email = ?, address = ?, working_hours = ?, certificate_no = ?,
        instagram_url = ?, maps_url = ?, seo_settings_json = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      body.name ?? existing.name,
      body.legal_name ?? existing.legal_name,
      (body.primary_domain ?? existing.primary_domain).trim().toLowerCase(),
      body.brand_primary ?? existing.brand_primary,
      body.brand_accent ?? existing.brand_accent,
      body.logo_path ?? existing.logo_path,
      body.phone_primary ?? existing.phone_primary,
      body.phone_secondary ?? existing.phone_secondary,
      body.whatsapp_number ?? existing.whatsapp_number,
      body.email ?? existing.email,
      body.address ?? existing.address,
      body.working_hours ?? existing.working_hours,
      body.certificate_no ?? existing.certificate_no,
      body.instagram_url ?? existing.instagram_url,
      body.maps_url ?? existing.maps_url,
      JSON.stringify(mergedSeo),
      existing.id
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 400 }
    );
  }
}
