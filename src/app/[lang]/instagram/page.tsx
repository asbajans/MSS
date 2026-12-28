import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Instagram, ArrowUpRight } from 'lucide-react';
import { getPageByPath } from '@/lib/db';
import { getRequestSite } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import { buildPageMetadata, getDefaultAlternatesForGroup, isValidLocale } from '@/lib/page-helpers';
import { PageShell } from '@/components/PageShell';
import { JsonLd } from '@/components/JsonLd';
import { sanitizeRichHtml } from '@/lib/sanitize';
import type { Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const page = getPageByPath(site.id, `/${lang}/instagram`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function InstagramPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);
  const page = getPageByPath(site.id, `/${locale}/instagram`);
  if (!page) notFound();

  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: dict.instagram, path: page.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />
      <section className="max-w-4xl mx-auto px-6 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center mx-auto shadow-lg">
          <Instagram className="w-8 h-8" />
        </div>
        <h1 className="text-4xl font-bold text-brand-primary">{page.h1}</h1>
        <p className="text-slate-600 max-w-xl mx-auto">{page.meta_description}</p>
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-start">
          <div
            className="prose prose-slate max-w-none"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(page.html_content) }}
          />
          <div className="mt-6">
            <a
              href={site.instagram_url || 'https://www.instagram.com/mustafasaatciadsp/'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-brand-primary hover:bg-brand-accent text-white font-semibold px-6 py-3 transition-colors"
            >
              <Instagram className="w-4 h-4" />
              @mustafasaatciadsp
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
