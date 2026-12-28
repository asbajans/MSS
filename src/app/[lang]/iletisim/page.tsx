import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { getPageByPath } from '@/lib/db';
import { getRequestSite } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import { buildPageMetadata, getDefaultAlternatesForGroup, isValidLocale } from '@/lib/page-helpers';
import { PageShell } from '@/components/PageShell';
import { LeadForm } from '@/components/LeadForm';
import { JsonLd } from '@/components/JsonLd';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const page = getPageByPath(site.id, `/${lang}/iletisim`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);
  const page = getPageByPath(site.id, `/${locale}/iletisim`);
  if (!page) notFound();

  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.contact, path: page.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      <section className="bg-gradient-to-br from-[#F4F8F9] to-white border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-6 max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">{dict.contact}</span>
          <h1 className="text-4xl font-bold text-brand-primary mt-2">{page.h1}</h1>
          <p className="text-slate-600 mt-3 text-lg">{page.meta_description}</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">{dict.addressTitle}</div>
              <p className="flex items-start gap-2.5 text-slate-800">
                <MapPin className="w-5 h-5 text-brand-accent shrink-0 mt-0.5" />
                <span>{site.address}</span>
              </p>
              <a
                href={site.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs font-semibold text-brand-accent underline"
              >
                {dict.directions}
              </a>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">{dict.phoneTitle}</div>
              <p className="flex items-center gap-2.5 text-slate-800">
                <Phone className="w-5 h-5 text-brand-accent shrink-0" />
                <span dir="ltr">
                  <a href={`tel:${site.phone_primary.replace(/\s+/g, '')}`} className="hover:text-brand-accent font-medium">{site.phone_primary}</a>
                  {site.phone_secondary && (
                    <>
                      {' / '}
                      <a href={`tel:${site.phone_secondary.replace(/\s+/g, '')}`} className="hover:text-brand-accent font-medium">{site.phone_secondary}</a>
                    </>
                  )}
                </span>
              </p>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Email</div>
              <p className="flex items-center gap-2.5 text-slate-800">
                <Mail className="w-5 h-5 text-brand-accent shrink-0" />
                <a href={`mailto:${site.email}`} className="hover:text-brand-accent font-medium">{site.email}</a>
              </p>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">{dict.hoursTitle}</div>
              <p className="flex items-start gap-2.5 text-slate-800">
                <Clock className="w-5 h-5 text-brand-accent shrink-0 mt-0.5" />
                <span>{site.working_hours}</span>
              </p>
            </div>
          </div>

          <img
            src="/images/about/waiting-room.jpg"
            alt={site.name}
            className="w-full h-64 object-cover rounded-2xl shadow-sm"
          />
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm">
            <h2 className="text-2xl font-bold text-brand-primary mb-6">{dict.bookAppointment}</h2>
            <LeadForm locale={locale} sourcePage={page.path} dict={dict} />
          </div>
        </div>
      </section>
    </PageShell>
  );
}
