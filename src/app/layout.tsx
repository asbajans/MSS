import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Inter } from 'next/font/google';
import './globals.css';
import Script from 'next/script';
import { resolveSiteByHost } from '@/lib/site';
import { parseSeoSettings } from '@/lib/db';
import { AttributionTracker } from '@/components/AttributionTracker';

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
    const idOk = (v?: string) => (v && /^[A-Za-z0-9-]{4,30}$/.test(v.trim()) ? v.trim() : '');
    ga4 = idOk(st.ga4Id);
    ads = idOk(st.adsId);
    gtm = idOk(st.gtmId);
    primary = site.brand_primary || primary;
    accent = site.brand_accent || accent;
  } catch {
    // fallback defaults during build
  }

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
      <body className="font-sans antialiased bg-[#FAF9F6] text-slate-800 min-h-screen flex flex-col">
        {gtm && (
          <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}</Script>
        )}
        {(ga4 || ads) && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4 || ads}`} strategy="afterInteractive" />
            <Script id="gtag-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${ga4 ? `gtag('config','${ga4}');` : ''}${ads ? `gtag('config','${ads}');` : ''}`}</Script>
          </>
        )}
        <AttributionTracker />
        {children}
      </body>
    </html>
  );
}
