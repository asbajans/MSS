import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { getPageByPath } from '@/lib/db';
import { getRequestSite, encodePathSegments } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import {
  buildPageMetadata,
  getAllTreatments,
  getDefaultAlternatesForGroup,
  isValidLocale,
} from '@/lib/page-helpers';
import { PageShell } from '@/components/PageShell';
import { JsonLd } from '@/components/JsonLd';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const page = getPageByPath(site.id, `/${lang}/tedaviler`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function TreatmentsListPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);

  const page = getPageByPath(site.id, `/${locale}/tedaviler`);
  if (!page) notFound();
  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const treatments = getAllTreatments(site.id, locale);
  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.treatments, path: page.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      <section className="bg-gradient-to-br from-[#F4F8F9] to-white border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-6 max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">{dict.treatments}</span>
          <h1 className="text-4xl font-bold text-brand-primary mt-2">{page.h1}</h1>
          <p className="text-lg text-slate-600 mt-4 leading-relaxed">{page.meta_description}</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {treatments.map((t) => (
            <a
              key={t.id}
              href={encodePathSegments(t.path)}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-brand-accent hover:shadow-xl transition-all flex flex-col"
            >
              <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                <img
                  src={t.cover_image || '/images/about/clinic-room.jpg'}
                  alt={t.h1}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <h2 className="text-xl font-bold text-brand-primary group-hover:text-brand-accent transition-colors">
                  {t.h1}
                </h2>
                <p className="text-sm text-slate-600 mt-2.5 leading-relaxed flex-1">{t.meta_description}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent">
                  {dict.viewDetails}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </a>
          ))}
        </div>

        <p className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
          {dict.medicalDisclaimer}
        </p>
      </section>
    </PageShell>
  );
}
