import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getRequestSite, safeDecodePath, buildAbsoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const rawPath = req.headers.get('x-md-path') || req.nextUrl.searchParams.get('path') || '';
  if (!rawPath) {
    return new NextResponse('Missing ?path= parameter', { status: 400 });
  }
  const decoded = safeDecodePath(rawPath).replace(/\.md$/i, '').replace(/\/+$/, '');
  const db = getDb();

  const blog = db
    .prepare("SELECT * FROM blog_posts WHERE site_id = ? AND path = ? AND status = 'published'")
    .get(site.id, decoded) as {
    h1: string;
    meta_description: string;
    geo_summary: string;
    published_at: string;
    updated_at: string;
    locale: string;
    plain_text: string;
    path: string;
  } | undefined;

  if (blog) {
    const md = [
      `# ${blog.h1}`,
      '',
      `- Source: ${buildAbsoluteUrl(origin, blog.path)}`,
      `- Publisher: ${site.name} (${site.address})`,
      `- Language: ${blog.locale.toUpperCase()}`,
      `- Published: ${blog.published_at || 'N/A'} | Updated: ${blog.updated_at || blog.published_at || 'N/A'}`,
      '',
      blog.geo_summary ? `> **Summary:** ${blog.geo_summary}\n` : `> ${blog.meta_description}\n`,
      blog.plain_text,
    ].join('\n');
    return new NextResponse(md, {
      status: 200,
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
  }

  const page = db
    .prepare('SELECT * FROM pages WHERE site_id = ? AND path = ?')
    .get(site.id, decoded) as {
    h1: string;
    meta_description: string;
    locale: string;
    markdown_content: string;
    plain_text: string;
    path: string;
  } | undefined;

  if (page) {
    const md = [
      `---`,
      `title: "${page.h1.replace(/"/g, '\\"')}"`,
      `source: "${buildAbsoluteUrl(origin, page.path)}"`,
      `clinic: "${site.name}"`,
      `language: "${page.locale}"`,
      `---`,
      '',
      page.markdown_content || `# ${page.h1}\n\n${page.plain_text}`,
    ].join('\n');
    return new NextResponse(md, {
      status: 200,
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
  }

  return new NextResponse('Not Found', { status: 404 });
}
