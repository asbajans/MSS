import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calendar, Clock, FileText, Sparkles, ArrowRight } from 'lucide-react';
import { getBlogAlternates, getBlogBySlug, getRelatedBlogs } from '@/lib/db';
import { getRequestSite, encodePathSegments } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildBlogJsonLdGraph } from '@/lib/seo';
import { buildBlogMetadata, isValidLocale } from '@/lib/page-helpers';
import { PageShell } from '@/components/PageShell';
import { FaqAccordion } from '@/components/FaqAccordion';
import { JsonLd } from '@/components/JsonLd';
import { sanitizeRichHtml } from '@/lib/sanitize';
import type { FaqItem, Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const post = getBlogBySlug(site.id, lang, slug);
  if (!post) return {};
  const alts = getBlogAlternates(site.id, post.translation_group).map((p) => ({
    locale: p.locale,
    path: p.path,
  }));
  return buildBlogMetadata(site, post, alts);
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);

  const post = getBlogBySlug(site.id, locale, slug);
  if (!post) notFound();

  const alts = getBlogAlternates(site.id, post.translation_group).map((p) => ({
    locale: p.locale,
    path: p.path,
  }));
  const related = getRelatedBlogs(site.id, locale, post.id, post.h1, 4);
  const readingMins = Math.max(2, Math.ceil((post.word_count || 350) / 190));

  let faqs: FaqItem[] = [];
  try {
    faqs = JSON.parse(post.faq_json || '[]');
  } catch {
    faqs = [];
  }

  const jsonLd = buildBlogJsonLdGraph(site, origin, post, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.blog, path: `/${locale}/blog` },
    { name: post.h1, path: post.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <article className="lg:col-span-8">
          <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-5">
            <a href={`/${locale}`} className="hover:text-brand-primary">{dict.home}</a>
            <span>/</span>
            <a href={`/${locale}/blog`} className="hover:text-brand-primary">{dict.blog}</a>
            <span>/</span>
            <span className="text-slate-700 truncate max-w-xs">{post.h1}</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl font-bold text-brand-primary leading-tight">
            {post.h1}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            {post.published_at && (
              <span>{dict.publishedLabel}: {post.published_at}</span>
            )}
            {post.updated_at && post.updated_at !== post.published_at && (
              <span>{dict.updatedLabel}: {post.updated_at}</span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {readingMins} {dict.readingTimeLabel}
            </span>
            <a
              href={`${encodePathSegments(post.path)}.md`}
              className="inline-flex items-center gap-1 text-brand-accent hover:underline"
            >
              <FileText className="w-3.5 h-3.5" />
              {dict.aiMarkdownLink}
            </a>
          </div>

          {post.cover_image && (
            <div className="mt-6 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={post.cover_image}
                alt={post.cover_alt || post.h1}
                className="w-full max-h-[440px] object-cover"
              />
            </div>
          )}

          {/* GEO Direct Answer Summary Box */}
          {post.geo_summary && (
            <div className="mt-6 rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                {dict.quickAnswerTitle}
              </div>
              <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed">{post.geo_summary}</p>
            </div>
          )}

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm">
            <div
              className="prose prose-slate max-w-none"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(post.html_content) }}
            />
          </div>

          <FaqAccordion items={faqs} title={dict.faqTitle} />

          <p className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
            {dict.medicalDisclaimer}
          </p>
        </article>

        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-brand-primary text-white p-6 space-y-4">
            <h2 className="text-xl font-bold">{site.name}</h2>
            <p className="text-sm text-white/80">{site.address}</p>
            <p className="text-xs text-teal-200">{site.working_hours}</p>
            <a
              href={`/${locale}/randevu`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent hover:bg-teal-500 text-white font-semibold py-3 transition-colors"
            >
              <Calendar className="w-4 h-4" />
              {dict.bookAppointment}
            </a>
          </div>

          {related.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold text-brand-primary mb-4">{dict.relatedArticles}</h3>
              <ul className="space-y-4">
                {related.map((r) => (
                  <li key={r.id}>
                    <a
                      href={encodePathSegments(r.path)}
                      className="group flex gap-3 items-start"
                    >
                      {r.cover_image && (
                        <img
                          src={r.cover_image}
                          alt={r.cover_alt || r.h1}
                          className="w-16 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                          loading="lazy"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-800 group-hover:text-brand-accent transition-colors line-clamp-2">
                          {r.h1}
                        </div>
                        <span className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400">
                          {r.published_at}
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </PageShell>
  );
}
