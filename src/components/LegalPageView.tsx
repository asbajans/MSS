import { ShieldCheck } from 'lucide-react';
import { getPageByPath } from '@/lib/db';
import { getRequestSite } from '@/lib/site';
import { getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import { getDefaultAlternatesForGroup } from '@/lib/page-helpers';
import { PageShell } from './PageShell';
import { JsonLd } from './JsonLd';
import { sanitizeRichHtml } from '@/lib/sanitize';
import type { Locale } from '@/lib/types';

export async function LegalPageView({ locale, slug }: { locale: Locale; slug: string }) {
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);
  const page = getPageByPath(site.id, `/${locale}/${slug}`);
  if (!page) return null;

  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const jsonLd = buildPageJsonLdGraph(site, origin, page, [
    { name: dict.home, path: `/${locale}` },
    { name: page.h1, path: page.path },
  ]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />
      <section className="bg-gradient-to-br from-[#F4F8F9] to-white border-b border-slate-200 py-12">
        <div className="max-w-4xl mx-auto px-6 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-accent">
            <ShieldCheck className="w-4 h-4" />
            {dict.corporate}
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-brand-primary">{page.h1}</h1>
          <p className="text-slate-600">{page.meta_description}</p>
        </div>
      </section>
      <div className="max-w-4xl mx-auto px-6 py-12">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm">
          <div
            className="prose prose-slate max-w-none"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(page.html_content) }}
          />
        </article>
      </div>
    </PageShell>
  );
}
