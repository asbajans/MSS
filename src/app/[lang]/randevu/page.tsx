import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPageByPath } from '@/lib/db';
import { getRequestSite } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import {
  buildPageMetadata,
  getDefaultAlternatesForGroup,
  getDoctorsList,
  isValidLocale,
} from '@/lib/page-helpers';
import { PageShell } from '@/components/PageShell';
import { LeadForm } from '@/components/LeadForm';
import { JsonLd } from '@/components/JsonLd';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const page = getPageByPath(site.id, `/${lang}/randevu`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function AppointmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ doctor?: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  const sp = await searchParams;
  const locale: Locale = lang;
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);
  const page = getPageByPath(site.id, `/${locale}/randevu`);
  if (!page) notFound();

  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const doctors = getDoctorsList(site.id, locale).map((d) => ({ slug: d.slug, name: d.h1 }));
  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.appointment, path: page.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      <section className="max-w-4xl mx-auto px-6 py-14 space-y-8">
        <div className="text-center space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">{dict.appointment}</span>
          <h1 className="text-4xl font-bold text-brand-primary">{page.h1}</h1>
          <p className="text-slate-600 max-w-2xl mx-auto">{page.meta_description}</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-10 shadow-md">
          <LeadForm
            locale={locale}
            sourcePage={page.path}
            dict={dict}
            doctors={doctors}
            showDoctorAndDate
            preselectedDoctor={sp.doctor || ''}
          />
        </div>
      </section>
    </PageShell>
  );
}
