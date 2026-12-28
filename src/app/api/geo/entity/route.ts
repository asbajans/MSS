import { NextResponse } from 'next/server';
import { getDb, parseEnabledLocales } from '@/lib/db';
import { getRequestSite, buildAbsoluteUrl } from '@/lib/site';
import { buildClinicJsonLd } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const db = getDb();

  const treatments = db
    .prepare("SELECT locale, h1, meta_description, path FROM pages WHERE site_id = ? AND page_type = 'tedavi' AND locale = 'tr'")
    .all(site.id) as Array<{ locale: string; h1: string; meta_description: string; path: string }>;

  const doctors = db
    .prepare("SELECT h1, meta_description, path, cover_image FROM pages WHERE site_id = ? AND page_type = 'hekim' AND locale = 'tr'")
    .all(site.id) as Array<{ h1: string; meta_description: string; path: string; cover_image: string }>;

  const blogCount = (
    db.prepare("SELECT COUNT(*) as c FROM blog_posts WHERE site_id = ? AND status = 'published'").get(site.id) as {
      c: number;
    }
  ).c;

  return NextResponse.json({
    '@context': 'https://schema.org',
    entity: buildClinicJsonLd(site, origin),
    supportedLocales: parseEnabledLocales(site),
    stats: {
      publishedArticles: blogCount,
      treatments: treatments.length,
      clinicians: doctors.length,
    },
    treatments: treatments.map((t) => ({
      name: t.h1,
      summary: t.meta_description,
      url: buildAbsoluteUrl(origin, t.path),
    })),
    clinicians: doctors.map((d) => ({
      name: d.h1,
      summary: d.meta_description,
      url: buildAbsoluteUrl(origin, d.path),
      image: d.cover_image ? `${origin}${d.cover_image}` : null,
    })),
    endpoints: {
      llmsTxt: `${origin}/llms.txt`,
      llmsFullTxt: `${origin}/llms-full.txt`,
      sitemap: `${origin}/sitemap.xml`,
      rss: `${origin}/feed.xml`,
      robots: `${origin}/robots.txt`,
    },
  });
}
