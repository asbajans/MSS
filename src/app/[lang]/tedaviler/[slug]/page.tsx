import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calendar, ArrowRight, FileText } from 'lucide-react';
import { getPageByPath, getRelatedBlogs } from '@/lib/db';
import { getRequestSite, safeDecodePath, encodePathSegments } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import {
  buildPageMetadata,
  getAllTreatments,
  getDefaultAlternatesForGroup,
  isValidLocale,
} from '@/lib/page-helpers';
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
  const decoded = safeDecodePath(slug);
  const page = getPageByPath(site.id, `/${lang}/tedaviler/${decoded}`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function TreatmentDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const decoded = safeDecodePath(slug);
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);

  const page = getPageByPath(site.id, `/${locale}/tedaviler/${decoded}`);
  if (!page) notFound();

  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const relatedTreatments = getAllTreatments(site.id, locale)
    .filter((t) => t.id !== page.id)
    .slice(0, 6);
  const relatedBlogs = getRelatedBlogs(site.id, locale, 0, page.h1, 3);

  let faqs: FaqItem[] = [];
  try {
    faqs = JSON.parse(page.faq_json || '[]');
  } catch {
    faqs = [];
  }

  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.treatments, path: `/${locale}/tedaviler` },
    { name: page.h1, path: page.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      <section className="bg-gradient-to-br from-[#F4F8F9] to-white border-b border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <nav className="flex items-center gap-2 text-xs text-slate-500">
              <a href={`/${locale}`} className="hover:text-brand-primary">{dict.home}</a>
              <span>/</span>
              <a href={`/${locale}/tedaviler`} className="hover:text-brand-primary">{dict.treatments}</a>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-bold text-brand-primary">{page.h1}</h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">{page.meta_description}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`/${locale}/randevu`}
                className="inline-flex items-center gap-2 rounded-full bg-brand-primary hover:bg-brand-accent text-white text-sm font-semibold px-6 py-3 transition-colors"
              >
                <Calendar className="w-4 h-4" />
                {dict.bookAppointment}
              </a>
              <a
                href={`${encodePathSegments(page.path)}.md`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-slate-600 hover:border-brand-accent"
              >
                <FileText className="w-3.5 h-3.5" />
                {dict.aiMarkdownLink}
              </a>
            </div>
          </div>
          {page.cover_image && (
            <div className="lg:col-span-5">
              <img
                src={page.cover_image}
                alt={page.h1}
                className="w-full h-72 object-cover rounded-2xl shadow-lg"
              />
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <article className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm">
            <div
              className="prose prose-slate max-w-none"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(page.html_content) }}
            />
          </div>
          <FaqAccordion items={faqs} title={dict.faqTitle} />
          <p className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
            {dict.medicalDisclaimer}
          </p>
        </article>

        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-brand-primary text-white p-6 space-y-4">
            <h2 className="text-xl font-bold">{dict.appointment}</h2>
            <p className="text-sm text-white/80">{site.working_hours}</p>
            <a
              href={`/${locale}/randevu`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent hover:bg-teal-500 text-white font-semibold py-3 transition-colors"
            >
              <Calendar className="w-4 h-4" />
              {dict.bookAppointment}
            </a>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-brand-primary mb-4">{dict.relatedTreatments}</h3>
            <ul className="space-y-2.5 text-sm">
              {relatedTreatments.map((t) => (
                <li key={t.id}>
                  <a
                    href={encodePathSegments(t.path)}
                    className="flex items-center justify-between text-slate-700 hover:text-brand-accent transition-colors"
                  >
                    <span>{t.h1}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {relatedBlogs.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold text-brand-primary mb-4">{dict.relatedArticles}</h3>
              <ul className="space-y-3 text-sm">
                {relatedBlogs.map((b) => (
                  <li key={b.id}>
                    <a
                      href={encodePathSegments(b.path)}
                      className="block font-medium text-slate-700 hover:text-brand-accent transition-colors"
                    >
                      {b.h1}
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
