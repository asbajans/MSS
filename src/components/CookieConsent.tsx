'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Cookie } from 'lucide-react';
import type { Locale } from '@/lib/types';

const PREF_KEY = 'saatci-visit-preference';
const PREF_VERSION = '2026-12';
const PREF_TTL_MS = 180 * 24 * 60 * 60 * 1000;

interface StoredPref {
  choice: 'allow' | 'decline';
  version: string;
  expiresAt: number;
}

const COPY: Record<
  Locale,
  { text: string; allow: string; decline: string; policy: string }
> = {
  tr: {
    text: 'İzin verirseniz, kısa süreli bir çerezle aktif ziyaret sayısını ve sitede geçirdiğiniz süreyi ölçebiliriz. Hasta bilgilerinizle eşleştirme yapılmaz. Seçiminiz siteyi kullanmanızı etkilemez.',
    allow: 'İzin ver',
    decline: 'Reddet',
    policy: 'Çerez politikası',
  },
  en: {
    text: 'With your permission, we can use a short-lived cookie to measure active visits and time spent on the site. This is never matched with patient information. Your choice does not affect your use of the site.',
    allow: 'Allow',
    decline: 'Decline',
    policy: 'Cookie policy',
  },
  de: {
    text: 'Mit Ihrer Erlaubnis können wir mit einem kurzlebigen Cookie die aktiven Besuche und die Verweildauer auf der Website messen. Es erfolgt keine Verknüpfung mit Patientendaten. Ihre Auswahl beeinträchtigt die Nutzung der Website nicht.',
    allow: 'Zulassen',
    decline: 'Ablehnen',
    policy: 'Cookie-Richtlinie',
  },
  ar: {
    text: 'بموافقتكم، يمكننا استخدام ملف ارتباط قصير المدة لقياس عدد الزيارات النشطة والوقت الذي تقضونه في الموقع. لا يتم ربط ذلك بمعلومات المرضى. لا يؤثر اختياركم على استخدام الموقع.',
    allow: 'السماح',
    decline: 'رفض',
    policy: 'سياسة ملفات الارتباط',
  },
};

function isDntOrGpcEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  return nav.doNotTrack === '1' || nav.msDoNotTrack === '1' || nav.globalPrivacyControl === true;
}

function readStoredPref(): StoredPref | null {
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPref;
    if (
      (parsed.choice !== 'allow' && parsed.choice !== 'decline') ||
      parsed.version !== PREF_VERSION ||
      !parsed.expiresAt ||
      parsed.expiresAt < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredPref(choice: 'allow' | 'decline') {
  try {
    const payload: StoredPref = {
      choice,
      version: PREF_VERSION,
      expiresAt: Date.now() + PREF_TTL_MS,
    };
    window.localStorage.setItem(PREF_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

function clearVisitCookie() {
  try {
    document.cookie = 'saatci_visit=; Max-Age=0; path=/; SameSite=Lax';
  } catch {
    // ignore
  }
}

function injectTrackingScripts(ga4Id?: string, adsId?: string, gtmId?: string) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (isDntOrGpcEnabled()) return;

  if (gtmId && !document.getElementById('saatci-gtm-script')) {
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.id = 'saatci-gtm-script';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(s);
  }

  const primaryTag = ga4Id || adsId;
  if (primaryTag && !document.getElementById('saatci-gtag-script')) {
    const s = document.createElement('script');
    s.id = 'saatci-gtag-script';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryTag)}`;
    document.head.appendChild(s);

    const init = document.createElement('script');
    init.id = 'saatci-gtag-init';
    init.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${ga4Id ? `gtag('config',${JSON.stringify(ga4Id)});` : ''}${adsId ? `gtag('config',${JSON.stringify(adsId)});` : ''}`;
    document.head.appendChild(init);
  }
}

export function CookieConsent({
  locale,
  ga4Id,
  adsId,
  gtmId,
}: {
  locale: Locale;
  ga4Id?: string;
  adsId?: string;
  gtmId?: string;
}) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const copy = COPY[locale] || COPY.tr;

  useEffect(() => {
    if (pathname?.startsWith('/admin')) {
      setVisible(false);
      return;
    }

    const dnt = isDntOrGpcEnabled();
    const existing = readStoredPref();

    if (dnt) {
      clearVisitCookie();
      setVisible(false);
    } else if (existing?.choice === 'allow') {
      injectTrackingScripts(ga4Id, adsId, gtmId);
      setVisible(false);
    } else if (existing?.choice === 'decline') {
      clearVisitCookie();
      setVisible(false);
    } else {
      setVisible(true);
    }

    const handleReopen = () => setVisible(true);
    window.addEventListener('saatci:open-cookie-preferences', handleReopen);
    return () => window.removeEventListener('saatci:open-cookie-preferences', handleReopen);
  }, [pathname, ga4Id, adsId, gtmId]);

  if (!visible || pathname?.startsWith('/admin')) return null;

  const choose = (choice: 'allow' | 'decline') => {
    writeStoredPref(choice);
    setVisible(false);
    if (choice === 'allow') {
      injectTrackingScripts(ga4Id, adsId, gtmId);
    } else {
      clearVisitCookie();
    }
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={copy.policy}
      className="fixed bottom-4 start-4 end-4 sm:end-auto sm:max-w-lg z-50 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-2xl p-5 text-slate-800"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0 mt-0.5">
          <Cookie className="w-4 h-4" />
        </div>
        <div className="space-y-3 text-sm">
          <p className="leading-relaxed text-slate-700">
            {copy.text}{' '}
            <a
              href={`/${locale}/cerez-politikasi`}
              className="underline text-brand-primary hover:text-brand-accent font-medium"
            >
              {copy.policy}
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => choose('allow')}
              className="rounded-full bg-brand-primary hover:bg-brand-accent text-white text-xs font-semibold px-5 py-2 transition-colors"
            >
              {copy.allow}
            </button>
            <button
              type="button"
              onClick={() => choose('decline')}
              className="rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-5 py-2 transition-colors"
            >
              {copy.decline}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
