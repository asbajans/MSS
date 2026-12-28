import { NextResponse } from 'next/server';
import { getRequestSite } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;

  const txt = `# Robots.txt for ${site.name} (${site.primary_domain})
# AI Search & GEO Discovery: ${origin}/llms.txt
# Full Knowledge Base: ${origin}/llms-full.txt

User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/admin
Disallow: /api/internal

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot
Allow: /

Sitemap: ${origin}/sitemap.xml
`;

  return new NextResponse(txt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
