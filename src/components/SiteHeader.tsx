'use client';

import { useState } from 'react';
import { Menu, X, Phone, Calendar, Globe, ChevronDown } from 'lucide-react';
import { LOCALE_LABELS, type UiDictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

export function SiteHeader({
  siteName,
  logoPath,
  phonePrimary,
  locale,
  dict,
  langLinks,
  treatments,
}: {
  siteName: string;
  logoPath: string;
  phonePrimary: string;
  locale: Locale;
  dict: UiDictionary;
  langLinks: Record<Locale, string>;
  treatments: Array<{ href: string; label: string }>;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [treatOpen, setTreatOpen] = useState(false);

  const curLang = LOCALE_LABELS[locale];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      {/* Top micro bar */}
      <div className="bg-brand-primary text-white/90 text-xs hidden md:block">
        <div className="max-w-7xl mx-auto px-6 h-8 flex items-center justify-between">
          <span>Maltepe, İstanbul · TR / EN / DE / AR</span>
          <div className="flex items-center gap-4">
            <a href={`tel:${phonePrimary.replace(/\s+/g, '')}`} className="hover:text-white inline-flex items-center gap-1.5">
              <Phone className="w-3 h-3" />
              <span dir="ltr">{phonePrimary}</span>
            </a>
            <a href={`/${locale}/kurumsal-bilgiler`} className="hover:text-white">
              ST-6075
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
        <a href={`/${locale}`} className="flex items-center gap-3 shrink-0">
          <img
            src={logoPath || '/images/brand/logo-v2.png'}
            alt={siteName}
            className="h-11 w-auto object-contain"
          />
        </a>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700">
          <a href={`/${locale}`} className="hover:text-brand-accent transition-colors">
            {dict.home}
          </a>

          <div
            className="relative"
            onMouseEnter={() => setTreatOpen(true)}
            onMouseLeave={() => setTreatOpen(false)}
          >
            <a
              href={`/${locale}/tedaviler`}
              className="inline-flex items-center gap-1 hover:text-brand-accent transition-colors py-2"
            >
              {dict.treatments}
              <ChevronDown className="w-4 h-4" />
            </a>
            {treatOpen && treatments.length > 0 && (
              <div className="absolute top-full start-0 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl p-2 grid grid-cols-1 gap-0.5 z-50">
                {treatments.map((t) => (
                  <a
                    key={t.href}
                    href={t.href}
                    className="rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-brand-accent transition-colors"
                  >
                    {t.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <a href={`/${locale}/hakkimizda`} className="hover:text-brand-accent transition-colors">
            {dict.about}
          </a>
          <a href={`/${locale}/blog`} className="hover:text-brand-accent transition-colors">
            {dict.blog}
          </a>
          <a href={`/${locale}/iletisim`} className="hover:text-brand-accent transition-colors">
            {dict.contact}
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Switcher (exact hreflang links) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-accent transition-colors"
              aria-label="Language"
            >
              <Globe className="w-3.5 h-3.5 text-brand-accent" />
              <span className="uppercase">{locale}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {langOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                <div className="absolute end-0 mt-2 w-40 rounded-xl border border-slate-200 bg-white shadow-xl p-1.5 z-50">
                  {(['tr', 'en', 'de', 'ar'] as Locale[]).map((l) => (
                    <a
                      key={l}
                      href={langLinks[l] || `/${l}`}
                      onClick={() => setLangOpen(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                        l === locale
                          ? 'bg-brand-primary/5 font-semibold text-brand-primary'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <img src={LOCALE_LABELS[l].flag} alt={l} className="w-4 h-3 object-cover rounded-sm" />
                      <span>{LOCALE_LABELS[l].label}</span>
                    </a>
                  ))}
                  <span className="sr-only">{curLang.label}</span>
                </div>
              </>
            )}
          </div>

          <a
            href={`/${locale}/randevu`}
            className="hidden sm:inline-flex items-center gap-2 rounded-full bg-brand-primary hover:bg-brand-accent text-white text-sm font-semibold px-5 py-2.5 transition-colors shadow-sm"
          >
            <Calendar className="w-4 h-4" />
            {dict.appointment}
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          <a href={`/${locale}`} className="block py-2 font-medium text-slate-800">{dict.home}</a>
          <a href={`/${locale}/tedaviler`} className="block py-2 font-medium text-slate-800">{dict.treatments}</a>
          <a href={`/${locale}/hakkimizda`} className="block py-2 font-medium text-slate-800">{dict.about}</a>
          <a href={`/${locale}/blog`} className="block py-2 font-medium text-slate-800">{dict.blog}</a>
          <a href={`/${locale}/iletisim`} className="block py-2 font-medium text-slate-800">{dict.contact}</a>
          <a href={`/${locale}/instagram`} className="block py-2 font-medium text-slate-800">{dict.instagram}</a>
          <a
            href={`/${locale}/randevu`}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-primary text-white font-semibold py-3"
          >
            <Calendar className="w-4 h-4" />
            {dict.appointment}
          </a>
        </div>
      )}
    </header>
  );
}
