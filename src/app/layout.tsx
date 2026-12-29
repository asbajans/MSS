import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Inter } from 'next/font/google';
import './globals.css';
import { resolveSiteByHost } from '@/lib/site';
import { parseSeoSettings } from '@/lib/db';
import { AttributionTracker } from '@/components/AttributionTracker';
import { CookieConsent } from '@/components/CookieConsent';
import type { Locale } from '@/lib/types';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-inter',
});

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const base: Metadata = {
    title: 'Saatçi Dental Clinic',
    description: 'Multilingual Dental Clinic & Oral Surgery Center',
  };
  try {
    const { site } = resolveSiteByHost(h.get('x-forwarded-host') || h.get('host'));
    const s = parseSeoSettings(site);
    const other: Record<string, string> = {};
    if (s.bingVerification) other['msvalidate.01'] = s.bingVerification;
    return {
      ...base,
      verification: {
        google: s.googleSiteVerification || undefined,
        yandex: s.yandexVerification || undefined,
        other: Object.keys(other).length ? other : undefined,
      },
    };
  } catch {
    return base;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const h = await headers();
  const locale = h.get('x-locale') || 'tr';
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const rawHost = h.get('x-forwarded-host') || h.get('host');
  let primary = '#1B3A4B';
  let accent = '#0D9488';
  let ga4 = '';
  let ads = '';
  let gtm = '';
  try {
    const { site } = resolveSiteByHost(rawHost);
    const st = parseSeoSettings(site);
    const cleanId = (v?: string) => (v && /^[A-Za-z0-9-]{4,30}$/.test(v.trim()) ? v.trim() : '');
    const rawGa4 = cleanId(st.ga4Id);
    const rawAds = cleanId(st.adsId);
    const rawGtm = cleanId(st.gtmId);
    gtm = rawGtm || (/^GTM-/i.test(rawGa4) ? rawGa4 : '');
    ga4 = /^G(T)?-/i.test(rawGa4) ? rawGa4 : '';
    ads = /^AW-/i.test(rawAds) ? rawAds : '';
    primary = site.brand_primary || primary;
    accent = site.brand_accent || accent;
  } catch {
    // fallback defaults during build
  }

  const hasGoogleTag = Boolean(gtm || ga4 || ads);
  const primaryGtag = ga4 || ads;
  const consentInitScript = hasGoogleTag
    ? [
        `window.dataLayer=window.dataLayer||[];`,
        `function gtag(){dataLayer.push(arguments);}`,
        `gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});`,
        `gtag('set','ads_data_redaction',true);`,
        `gtag('js',new Date());`,
        ga4 ? `gtag('config',${JSON.stringify(ga4)});` : '',
        ads ? `gtag('config',${JSON.stringify(ads)});` : '',
        gtm ? `window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});` : '',
      ].join('')
    : '';

  return (
    <html
      lang={locale}
      dir={dir}
      className={inter.variable}
      style={
        {
          '--brand-primary': primary,
          '--brand-accent': accent,
        } as React.CSSProperties
      }
    >
      {hasGoogleTag && (
        <head>
          <script
            id="saatci-consent-init"
            dangerouslySetInnerHTML={{ __html: consentInitScript }}
          />
          {gtm && (
            <script
              id="saatci-gtm-script"
              async
              src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`}
            />
          )}
          {primaryGtag && (
            <script
              id="saatci-gtag-script"
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryGtag)}`}
            />
          )}
        </head>
      )}
      <body className="font-sans antialiased bg-[#FAF9F6] text-slate-800 min-h-screen flex flex-col">
        {gtm && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtm)}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        )}
        <AttributionTracker />
        {children}
        <CookieConsent
          locale={(['tr', 'en', 'de', 'ar'].includes(locale) ? locale : 'tr') as Locale}
        />
      </body>
    </html>
  );
}
