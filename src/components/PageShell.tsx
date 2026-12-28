import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { getSiteDict } from '@/lib/texts';
import { getHeaderTreatments, getLangLinksMap } from '@/lib/page-helpers';
import type { Locale, Site } from '@/lib/types';

export function PageShell({
  site,
  locale,
  alternates,
  children,
}: {
  site: Site;
  locale: Locale;
  alternates: Array<{ locale: string; path: string }>;
  children: React.ReactNode;
}) {
  const dict = getSiteDict(site.id, locale);
  const treatments = getHeaderTreatments(site.id, locale);
  const langLinks = getLangLinksMap(alternates);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader
        siteName={site.name}
        logoPath={site.logo_path}
        phonePrimary={site.phone_primary}
        locale={locale}
        dict={dict}
        langLinks={langLinks}
        treatments={treatments}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter site={site} locale={locale} dict={dict} treatments={treatments} />
    </div>
  );
}
