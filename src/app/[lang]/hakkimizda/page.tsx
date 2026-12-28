import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { getPageByPath } from '@/lib/db';
import { getRequestSite, encodePathSegments } from '@/lib/site';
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

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const page = getPageByPath(site.id, `/${lang}/hakkimizda`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);
  const page = getPageByPath(site.id, `/${locale}/hakkimizda`);
  if (!page) notFound();

  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const doctors = getDoctorsList(site.id, locale);
  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.about, path: page.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      <section className="bg-gradient-to-br from-[#F4F8F9] to-white border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-accent">
              <ShieldCheck className="w-4 h-4" />
              {dict.about}
            </span>
            <h1 className="text-4xl font-bold text-brand-primary">{page.h1}</h1>
            <p className="text-lg text-slate-600 leading-relaxed">{page.meta_description}</p>
          </div>
          <div className="lg:col-span-5">
            <img
              src="/images/about/clinic-room.jpg"
              alt={page.h1}
              className="w-full h-72 object-cover rounded-2xl shadow-lg"
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-14 space-y-14">
        {/* Doctors Grid */}
        <div>
          <h2 className="text-3xl font-bold text-brand-primary mb-8">{dict.doctors}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {doctors.map((d) => (
              <a
                key={d.id}
                href={encodePathSegments(d.path)}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-xl transition-all"
              >
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  <img
                    src={d.cover_image || '/images/about/doctors/mustafa-saatci-v2.png'}
                    alt={d.h1}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-brand-primary">{d.h1}</h3>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3">{d.meta_description}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-accent">
                    {dict.doctorProfile}
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Rich Imported About Copy */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm">
          <div
            className="prose prose-slate max-w-none"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(page.html_content) }}
          />
        </article>

        {/* Gallery & Certifications */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <img src="/images/about/waiting-room.jpg" alt="Waiting room" className="w-full h-64 object-cover rounded-2xl" />
          <img src="/images/about/equipment.jpg" alt="Equipment" className="w-full h-64 object-cover rounded-2xl" />
          <img src="/images/about/certifications.png" alt="Certifications" className="w-full h-64 object-contain rounded-2xl bg-white border border-slate-200 p-4" />
        </div>
      </section>
    </PageShell>
  );
}
