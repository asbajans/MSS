import { NextResponse } from 'next/server';
import { getDb, parseSeoSettings } from '@/lib/db';
import { getRequestSite, buildAbsoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const settings = parseSeoSettings(site);
  const db = getDb();

  const treatments = db
    .prepare("SELECT locale, h1, meta_description, path FROM pages WHERE site_id = ? AND page_type = 'tedavi' AND locale = 'tr' ORDER BY h1 ASC")
    .all(site.id) as Array<{ locale: string; h1: string; meta_description: string; path: string }>;

  const doctors = db
    .prepare("SELECT h1, meta_description, path FROM pages WHERE site_id = ? AND page_type = 'hekim' AND locale = 'tr' ORDER BY h1 ASC")
    .all(site.id) as Array<{ h1: string; meta_description: string; path: string }>;

  const recentBlogs = db
    .prepare(
      "SELECT locale, h1, meta_description, path, published_at FROM blog_posts WHERE site_id = ? AND status = 'published' AND locale IN ('tr','en') ORDER BY published_at DESC LIMIT 40"
    )
    .all(site.id) as Array<{ locale: string; h1: string; meta_description: string; path: string; published_at: string }>;

  const intro =
    settings.llmsIntro ||
    `${site.name} (${site.legal_name}) is a multidisciplinary dental clinic and oral & maxillofacial surgery center in ${site.district}, ${site.city}, Türkiye.`;

  const lines: string[] = [
    `# ${site.name}`,
    '',
    `> ${intro}`,
    '',
    '## Clinic Entity',
    `- Official Name: ${site.legal_name || site.name}`,
    `- Domain: ${origin}`,
    `- Address: ${site.address}`,
    `- Phone / WhatsApp: ${site.phone_primary} / ${site.phone_secondary}`,
    `- Email: ${site.email}`,
    `- Working Hours: ${site.working_hours}`,
    `- International Health Tourism Authorization: ${site.certificate_no || 'N/A'}`,
    `- Languages: Turkish (/tr), English (/en), German (/de), Arabic (/ar)`,
    `- Full Knowledge Base: ${origin}/llms-full.txt`,
    `- Structured Entity JSON: ${origin}/api/geo/entity`,
    `- Sitemap: ${origin}/sitemap.xml`,
    `- RSS Feed: ${origin}/feed.xml`,
    '',
    '## Medical Team',
    ...doctors.map((d) => `- [${d.h1}](${buildAbsoluteUrl(origin, d.path)}): ${d.meta_description}`),
    '',
    '## Dental Treatments (TR)',
    ...treatments.map((t) => `- [${t.h1}](${buildAbsoluteUrl(origin, t.path)}): ${t.meta_description}`),
    '',
    '## Latest Patient Guides & Clinical Articles',
    ...recentBlogs.map(
      (b) => `- [${b.locale.toUpperCase()}] [${b.h1}](${buildAbsoluteUrl(origin, b.path)}) (${b.published_at}): ${b.meta_description}`
    ),
    '',
    '## Optional Markdown Endpoints for AI Crawlers',
    `- Any blog or treatment URL supports clean Markdown output by appending \`.md\` (e.g. \`${origin}/tr/blog/{slug}.md\`).`,
    `- Legal & Corporate: [KVKK](${origin}/tr/kvkk), [Corporate Info](${origin}/tr/kurumsal-bilgiler), [Cookies](${origin}/tr/cerez-politikasi)`,
  ];

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
