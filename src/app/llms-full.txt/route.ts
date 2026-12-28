import { NextResponse } from 'next/server';
import { getDb, parseSeoSettings } from '@/lib/db';
import { getRequestSite, buildAbsoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const settings = parseSeoSettings(site);
  const db = getDb();

  const pages = db
    .prepare(
      "SELECT locale, page_type, h1, meta_description, path, plain_text FROM pages WHERE site_id = ? AND locale = 'tr' AND page_type IN ('ana_sayfa','hakkimizda','hekim','tedavi','iletisim') ORDER BY page_type, path"
    )
    .all(site.id) as Array<{ locale: string; page_type: string; h1: string; meta_description: string; path: string; plain_text: string }>;

  const blogs = db
    .prepare(
      "SELECT locale, h1, meta_description, geo_summary, path, published_at, plain_text FROM blog_posts WHERE site_id = ? AND status = 'published' AND locale IN ('tr','en') ORDER BY published_at DESC LIMIT 80"
    )
    .all(site.id) as Array<{
    locale: string;
    h1: string;
    meta_description: string;
    geo_summary: string;
    path: string;
    published_at: string;
    plain_text: string;
  }>;

  const lines: string[] = [
    `# ${site.name} — Full Clinical Knowledge Base (llms-full.txt)`,
    '',
    `> ${settings.llmsIntro || site.name}`,
    `Address: ${site.address} | Phone: ${site.phone_primary} | Email: ${site.email} | Certificate: ${site.certificate_no}`,
    `Note: Content is strictly informational and does not replace clinical dental examination.`,
    '',
    '---',
    '## Core Pages & Treatments',
    '',
  ];

  for (const p of pages) {
    lines.push(`### ${p.h1} (${p.page_type})`);
    lines.push(`URL: ${buildAbsoluteUrl(origin, p.path)}`);
    lines.push(`Summary: ${p.meta_description}`);
    lines.push('');
    lines.push((p.plain_text || '').slice(0, 1400));
    lines.push('');
  }

  lines.push('---', '## Patient Education Articles (Latest 80 TR/EN)', '');
  for (const b of blogs) {
    lines.push(`### [${b.locale.toUpperCase()}] ${b.h1}`);
    lines.push(`URL: ${buildAbsoluteUrl(origin, b.path)} | Published: ${b.published_at}`);
    if (b.geo_summary) lines.push(`Direct Answer: ${b.geo_summary}`);
    else if (b.meta_description) lines.push(`Summary: ${b.meta_description}`);
    lines.push('');
    lines.push((b.plain_text || '').slice(0, 700));
    lines.push('');
  }

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
