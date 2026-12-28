import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { getPageByPath, getRecentBlogs } from '@/lib/db';
import { getRequestSite, encodePathSegments } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import { buildPageMetadata, getDefaultAlternatesForGroup, isValidLocale } from '@/lib/page-helpers';
import { PageShell } from '@/components/PageShell';
import { JsonLd } from '@/components/JsonLd';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const page = getPageByPath(site.id, `/${lang}/blog`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function BlogIndexPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const sp = await searchParams;
  const q = String(sp.q || '').trim();
  const pageNum = Math.max(1, Number(sp.page) || 1);
  const perPage = 12;

  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);

  const page = getPageByPath(site.id, `/${locale}/blog`);
  if (!page) notFound();
  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);

  const { items, total } = getRecentBlogs(site.id, locale, perPage, (pageNum - 1) * perPage, q);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.blog, path: page.path },
  ]);

  const buildPageUrl = (n: number) => {
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (n > 1) qs.set('page', String(n));
    const s = qs.toString();
    return `/${locale}/blog${s ? `?${s}` : ''}`;
  };

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      <section className="bg-gradient-to-br from-[#F4F8F9] to-white border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">
              {total} {dict.articlesCountLabel}
            </span>
            <h1 className="text-4xl font-bold text-brand-primary mt-1">{page.h1}</h1>
            <p className="text-slate-600 mt-3 leading-relaxed">{page.meta_description}</p>
          </div>
          <form action={`/${locale}/blog`} method="GET" className="w-full max-w-md">
            <div className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 shadow-sm">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder={dict.searchPlaceholder}
                className="w-full bg-transparent outline-none text-sm"
              />
              <button
                type="submit"
                className="rounded-full bg-brand-primary text-white text-xs font-semibold px-4 py-1.5 hover:bg-brand-accent transition-colors"
              >
                {dict.searchButton}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-12">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
            {dict.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((b) => (
              <a
                key={b.id}
                href={encodePathSegments(b.path)}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-brand-accent hover:shadow-xl transition-all flex flex-col"
              >
                {b.cover_image && (
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={b.cover_image}
                      alt={b.cover_alt || b.h1}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span>{b.published_at}</span>
                    {b.is_ai_generated === 1 && (
                      <span className="rounded-full bg-teal-50 text-teal-700 px-2 py-0.5 font-medium">
                        Yeni
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-brand-primary group-hover:text-brand-accent transition-colors leading-snug">
                    {b.h1}
                  </h2>
                  <p className="text-sm text-slate-600 mt-2.5 line-clamp-3 flex-1">
                    {b.geo_summary || b.meta_description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-accent">
                    {dict.readMore}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-12 flex items-center justify-center gap-2 flex-wrap">
            {pageNum > 1 && (
              <a
                href={buildPageUrl(pageNum - 1)}
                className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-brand-accent"
              >
                {dict.prev}
              </a>
            )}
            <span className="px-4 py-2 text-sm text-slate-500">
              {pageNum} / {totalPages}
            </span>
            {pageNum < totalPages && (
              <a
                href={buildPageUrl(pageNum + 1)}
                className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-brand-accent"
              >
                {dict.next}
              </a>
            )}
          </nav>
        )}
      </section>
    </PageShell>
  );
}
