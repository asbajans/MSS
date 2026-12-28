import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { calculateSeoGeoScore, countWords, extractFaqsFromHtml, stripHtml } from '@/lib/seo';
import { sanitizeRichHtml, slugifyAscii } from '@/lib/sanitize';
import { dispatchIndexing } from '@/lib/indexing';
import { buildAbsoluteUrl } from '@/lib/site';
import type { Site } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const sp = req.nextUrl.searchParams;
  const siteId = Number(sp.get('siteId')) || 1;
  const kind = sp.get('kind') || 'blog'; // blog | page
  const locale = sp.get('locale') || '';
  const q = (sp.get('q') || '').trim();
  const limit = Math.min(100, Number(sp.get('limit')) || 40);
  const offset = Math.max(0, Number(sp.get('offset')) || 0);

  const db = getDb();
  const where: string[] = ['site_id = ?'];
  const params: (string | number)[] = [siteId];

  if (locale) {
    where.push('locale = ?');
    params.push(locale);
  }
  if (q) {
    where.push('(h1 LIKE ? OR seo_title LIKE ? OR path LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  if (kind === 'page') {
    const total = (
      db.prepare(`SELECT COUNT(*) as c FROM pages WHERE ${where.join(' AND ')}`).get(...params) as { c: number }
    ).c;
    const items = db
      .prepare(`SELECT * FROM pages WHERE ${where.join(' AND ')} ORDER BY page_type, locale, path LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);
    return NextResponse.json({ items, total });
  }

  const total = (
    db.prepare(`SELECT COUNT(*) as c FROM blog_posts WHERE ${where.join(' AND ')}`).get(...params) as { c: number }
  ).c;
  const items = db
    .prepare(`SELECT * FROM blog_posts WHERE ${where.join(' AND ')} ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  return NextResponse.json({ items, total });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as {
      site_id: number;
      locale: string;
      slug?: string;
      h1: string;
      seo_title?: string;
      meta_description?: string;
      geo_summary?: string;
      cover_image?: string;
      cover_alt?: string;
      html_content: string;
      status?: 'published' | 'draft';
      in_sitemap?: number;
      dispatch?: boolean;
    };

    const db = getDb();
    const site = db.prepare('SELECT * FROM sites WHERE id = ?').get(body.site_id) as Site | undefined;
    if (!site) return NextResponse.json({ error: 'Site not found' }, { status: 404 });

    const locale = body.locale || 'tr';
    const slug = slugifyAscii(body.slug || body.h1) || `post-${Date.now()}`;
    const relPath = `/${locale}/blog/${slug}`;
    const cleanHtml = sanitizeRichHtml(body.html_content || '');
    const wordCount = countWords(cleanHtml);
    const faqs = extractFaqsFromHtml(cleanHtml);
    const seoScore = calculateSeoGeoScore({
      seoTitle: body.seo_title || body.h1,
      metaDescription: body.meta_description || body.geo_summary,
      h1: body.h1,
      htmlContent: cleanHtml,
      wordCount,
      coverImage: body.cover_image,
      coverAlt: body.cover_alt || body.h1,
      geoSummary: body.geo_summary,
      faqs,
    });
    const today = new Date().toISOString().slice(0, 10);
    const group = `${slug}-${crypto.randomBytes(2).toString('hex')}`;

    const info = db
      .prepare(
        `INSERT INTO blog_posts (
          site_id, translation_group, locale, slug, path, status, published_at, updated_at,
          h1, seo_title, meta_description, geo_summary, cover_image, cover_alt,
          word_count, html_content, plain_text, faq_json, sources_json, seo_score, in_sitemap, is_ai_generated
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, 0)`
      )
      .run(
        site.id,
        group,
        locale,
        slug,
        relPath,
        body.status || 'published',
        today,
        today,
        body.h1,
        body.seo_title || body.h1,
        body.meta_description || '',
        body.geo_summary || '',
        body.cover_image || '',
        body.cover_alt || body.h1,
        wordCount,
        cleanHtml,
        stripHtml(cleanHtml),
        JSON.stringify(faqs),
        seoScore,
        body.in_sitemap ?? 1
      );

    if (body.dispatch && (body.status || 'published') === 'published') {
      await dispatchIndexing(site, [buildAbsoluteUrl(`https://${site.primary_domain}`, relPath)]);
    }

    return NextResponse.json({ ok: true, id: Number(info.lastInsertRowid), path: relPath, seoScore }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Create failed' }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as {
      kind: 'blog' | 'page';
      id: number;
      h1?: string;
      seo_title?: string;
      meta_description?: string;
      geo_summary?: string;
      cover_image?: string;
      cover_alt?: string;
      html_content?: string;
      status?: 'published' | 'draft';
      in_sitemap?: number;
      dispatch?: boolean;
    };

    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);

    if (body.kind === 'page') {
      const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(body.id) as Record<string, unknown> | undefined;
      if (!existing) return NextResponse.json({ error: 'Page not found' }, { status: 404 });

      const html = sanitizeRichHtml(String(body.html_content ?? existing.html_content ?? ''));
      const wordCount = countWords(html);
      const faqs = extractFaqsFromHtml(html);
      const seoTitle = String(body.seo_title ?? existing.seo_title ?? '');
      const metaDesc = String(body.meta_description ?? existing.meta_description ?? '');
      const h1 = String(body.h1 ?? existing.h1 ?? '');
      const cover = String(body.cover_image ?? existing.cover_image ?? '');
      const seoScore = calculateSeoGeoScore({
        seoTitle,
        metaDescription: metaDesc,
        h1,
        htmlContent: html,
        wordCount,
        coverImage: cover,
        coverAlt: h1,
        faqs,
      });

      db.prepare(
        `UPDATE pages SET h1=?, seo_title=?, meta_description=?, cover_image=?, html_content=?, plain_text=?,
         word_count=?, faq_json=?, seo_score=?, in_sitemap=?, updated_at=datetime('now') WHERE id=?`
      ).run(
        h1,
        seoTitle,
        metaDesc,
        cover,
        html,
        stripHtml(html),
        wordCount,
        JSON.stringify(faqs),
        seoScore,
        body.in_sitemap ?? existing.in_sitemap,
        body.id
      );
      return NextResponse.json({ ok: true, seoScore });
    }

    const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(body.id) as Record<string, unknown> | undefined;
    if (!existing) return NextResponse.json({ error: 'Blog post not found' }, { status: 404 });

    const html = sanitizeRichHtml(String(body.html_content ?? existing.html_content ?? ''));
    const wordCount = countWords(html);
    const faqs = extractFaqsFromHtml(html);
    const seoTitle = String(body.seo_title ?? existing.seo_title ?? '');
    const metaDesc = String(body.meta_description ?? existing.meta_description ?? '');
    const geoSummary = String(body.geo_summary ?? existing.geo_summary ?? '');
    const h1 = String(body.h1 ?? existing.h1 ?? '');
    const cover = String(body.cover_image ?? existing.cover_image ?? '');
    const coverAlt = String(body.cover_alt ?? existing.cover_alt ?? h1);
    const status = String(body.status ?? existing.status ?? 'published');
    const seoScore = calculateSeoGeoScore({
      seoTitle,
      metaDescription: metaDesc,
      h1,
      htmlContent: html,
      wordCount,
      coverImage: cover,
      coverAlt,
      geoSummary,
      faqs,
    });

    db.prepare(
      `UPDATE blog_posts SET h1=?, seo_title=?, meta_description=?, geo_summary=?, cover_image=?, cover_alt=?,
       html_content=?, plain_text=?, word_count=?, faq_json=?, seo_score=?, status=?, in_sitemap=?, updated_at=? WHERE id=?`
    ).run(
      h1,
      seoTitle,
      metaDesc,
      geoSummary,
      cover,
      coverAlt,
      html,
      stripHtml(html),
      wordCount,
      JSON.stringify(faqs),
      seoScore,
      status,
      body.in_sitemap ?? existing.in_sitemap,
      today,
      body.id
    );

    if (body.dispatch && status === 'published') {
      const site = db.prepare('SELECT * FROM sites WHERE id = ?').get(existing.site_id) as Site | undefined;
      if (site) {
        await dispatchIndexing(site, [buildAbsoluteUrl(`https://${site.primary_domain}`, String(existing.path))]);
      }
    }

    return NextResponse.json({ ok: true, seoScore });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Update failed' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  getDb().prepare('DELETE FROM blog_posts WHERE id = ?').run(id);
  return NextResponse.json({ ok: true });
}
