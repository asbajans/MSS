import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getRequestSite, buildAbsoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const db = getDb();

  const pages = db
    .prepare('SELECT locale, translation_group, path, updated_at, page_type FROM pages WHERE site_id = ? AND in_sitemap = 1 ORDER BY page_type, locale, path')
    .all(site.id) as Array<{ locale: string; translation_group: string; path: string; updated_at: string; page_type: string }>;

  const blogs = db
    .prepare(
      "SELECT locale, translation_group, path, updated_at, published_at FROM blog_posts WHERE site_id = ? AND status = 'published' AND in_sitemap = 1 ORDER BY published_at DESC, locale"
    )
    .all(site.id) as Array<{ locale: string; translation_group: string; path: string; updated_at: string; published_at: string }>;

  const pageGroups = new Map<string, Array<{ locale: string; path: string }>>();
  for (const p of pages) {
    const arr = pageGroups.get(p.translation_group) || [];
    arr.push({ locale: p.locale, path: p.path });
    pageGroups.set(p.translation_group, arr);
  }

  const blogGroups = new Map<string, Array<{ locale: string; path: string }>>();
  for (const b of blogs) {
    const arr = blogGroups.get(b.translation_group) || [];
    arr.push({ locale: b.locale, path: b.path });
    blogGroups.set(b.translation_group, arr);
  }

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];

  for (const p of pages) {
    const loc = buildAbsoluteUrl(origin, p.path);
    const alts = pageGroups.get(p.translation_group) || [];
    const lastmod = (p.updated_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    const priority = p.page_type === 'ana_sayfa' ? '1.0' : p.page_type === 'tedavi' ? '0.9' : '0.7';
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(loc)}</loc>`);
    lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
    lines.push(`    <changefreq>${p.page_type === 'blog_listesi' ? 'daily' : 'weekly'}</changefreq>`);
    lines.push(`    <priority>${priority}</priority>`);
    for (const alt of alts) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.locale)}" href="${escapeXml(buildAbsoluteUrl(origin, alt.path))}" />`
      );
    }
    const def = alts.find((a) => a.locale === site.default_locale) || alts[0];
    if (def) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(buildAbsoluteUrl(origin, def.path))}" />`
      );
    }
    lines.push('  </url>');
  }

  for (const b of blogs) {
    const loc = buildAbsoluteUrl(origin, b.path);
    const alts = blogGroups.get(b.translation_group) || [];
    const lastmod = (b.updated_at || b.published_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(loc)}</loc>`);
    lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
    lines.push('    <changefreq>monthly</changefreq>');
    lines.push('    <priority>0.7</priority>');
    for (const alt of alts) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.locale)}" href="${escapeXml(buildAbsoluteUrl(origin, alt.path))}" />`
      );
    }
    const def = alts.find((a) => a.locale === site.default_locale) || alts[0];
    if (def) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(buildAbsoluteUrl(origin, def.path))}" />`
      );
    }
    lines.push('  </url>');
  }

  lines.push('</urlset>');

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
