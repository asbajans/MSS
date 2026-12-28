import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getRequestSite, buildAbsoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

function esc(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function GET() {
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const db = getDb();

  const items = db
    .prepare(
      "SELECT locale, h1, meta_description, geo_summary, path, published_at FROM blog_posts WHERE site_id = ? AND status = 'published' ORDER BY published_at DESC, id DESC LIMIT 40"
    )
    .all(site.id) as Array<{
    locale: string;
    h1: string;
    meta_description: string;
    geo_summary: string;
    path: string;
    published_at: string;
  }>;

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${esc(site.name)} — Dental Health Guides</title>`,
    `    <link>${esc(origin)}</link>`,
    `    <description>${esc(site.name)} multilingual oral health and dentistry guides (TR/EN/DE/AR).</description>`,
    `    <atom:link href="${esc(origin)}/feed.xml" rel="self" type="application/rss+xml" />`,
    `    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub" />`,
    ...items.map((item) => {
      const link = buildAbsoluteUrl(origin, item.path);
      const pubDate = item.published_at ? new Date(item.published_at).toUTCString() : new Date().toUTCString();
      return [
        '    <item>',
        `      <title>${esc(`[${item.locale.toUpperCase()}] ${item.h1}`)}</title>`,
        `      <link>${esc(link)}</link>`,
        `      <guid isPermaLink="true">${esc(link)}</guid>`,
        `      <pubDate>${esc(pubDate)}</pubDate>`,
        `      <description>${esc(item.geo_summary || item.meta_description)}</description>`,
        '    </item>',
      ].join('\n');
    }),
    '  </channel>',
    '</rss>',
  ].join('\n');

  return new NextResponse(xml, {
    status: 200,
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
