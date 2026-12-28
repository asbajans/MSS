import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calendar, ArrowLeft } from 'lucide-react';
import { getPageByPath } from '@/lib/db';
import { getRequestSite, safeDecodePath, encodePathSegments } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import {
  buildPageMetadata,
  getDefaultAlternatesForGroup,
  getDoctorsList,
  isValidLocale,
} from '@/lib/page-helpers';
import { PageShell } from '@/components/PageShell';
import { JsonLd } from '@/components/JsonLd';
import { sanitizeRichHtml } from '@/lib/sanitize';
import type { Locale } from '@/lib/types';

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
  const page = getPageByPath(site.id, `/${lang}/hekimler/${decoded}`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function DoctorPage({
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

  const page = getPageByPath(site.id, `/${locale}/hekimler/${decoded}`);
  if (!page) notFound();

  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const otherDoctors = getDoctorsList(site.id, locale).filter((d) => d.id !== page.id);
  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.about, path: `/${locale}/hakkimizda` },
    { name: page.h1, path: page.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      <div className="max-w-5xl mx-auto px-6 py-12">
        <a
          href={`/${locale}/hakkimizda`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-primary mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          {dict.doctors}
        </a>

        <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 bg-slate-100">
            <img
              src={page.cover_image || '/images/about/doctors/mustafa-saatci-v2.png'}
              alt={page.h1}
              className="w-full h-full min-h-[340px] object-cover object-top"
            />
          </div>
          <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-center space-y-5">
            <h1 className="text-3xl md:text-4xl font-bold text-brand-primary">{page.h1}</h1>
            <div
              className="prose prose-slate max-w-none"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(page.html_content) }}
            />
            <div className="pt-2">
              <a
                href={`/${locale}/randevu?doctor=${encodeURIComponent(page.slug)}`}
                className="inline-flex items-center gap-2 rounded-full bg-brand-primary hover:bg-brand-accent text-white font-semibold px-6 py-3 transition-colors"
              >
                <Calendar className="w-4 h-4" />
                {dict.appointment}
              </a>
            </div>
          </div>
        </div>

        {otherDoctors.length > 0 && (
          <div className="mt-14">
            <h2 className="text-2xl font-bold text-brand-primary mb-6">{dict.doctors}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {otherDoctors.map((d) => (
                <a
                  key={d.id}
                  href={encodePathSegments(d.path)}
                  className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 hover:border-brand-accent hover:shadow-md transition-all"
                >
                  <img
                    src={d.cover_image || '/images/about/doctors/mustafa-saatci-v2.png'}
                    alt={d.h1}
                    className="w-20 h-20 rounded-xl object-cover object-top shrink-0"
                  />
                  <div>
                    <h3 className="font-bold text-brand-primary">{d.h1}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2 mt-1">{d.meta_description}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
