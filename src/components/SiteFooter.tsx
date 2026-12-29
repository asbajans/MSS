import { MapPin, Phone, Mail, Clock, ShieldCheck, MessageCircle } from 'lucide-react';
import { CookiePrefsButton } from './CookiePrefsButton';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale, Site } from '@/lib/types';

const PREFS_LABEL: Record<Locale, string> = {
  tr: 'Ziyaret ölçümü tercihleri',
  en: 'Visit measurement preferences',
  de: 'Einstellungen zur Besuchsmessung',
  ar: 'تفضيلات قياس الزيارة',
};

export function SiteFooter({
  site,
  locale,
  dict,
  treatments,
}: {
  site: Site;
  locale: Locale;
  dict: UiDictionary;
  treatments: Array<{ href: string; label: string }>;
}) {
  const year = new Date().getFullYear();
  return (
    <>
      <footer className="bg-brand-primary text-white/85 mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="inline-block rounded-xl bg-white p-2.5">
              <img
                src={site.logo_path || '/images/brand/logo-v2.png'}
                alt={site.name}
                className="h-10 w-auto object-contain"
              />
            </div>
            <p className="text-sm text-white/75 leading-relaxed">{site.legal_name || site.name}</p>
            {site.certificate_no && (
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-teal-200">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{dict.healthTourismBadge}: {site.certificate_no}</span>
              </div>
            )}
            <div className="pt-2">
              <div className="inline-block rounded-2xl bg-white px-5 py-3 shadow-sm">
                <img
                  src="/images/brand/healthturkiye.png"
                  alt="Health Türkiye"
                  className="h-16 sm:h-20 w-auto object-contain"
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">{dict.treatments}</h3>
            <ul className="space-y-2 text-sm text-white/75">
              {treatments.slice(0, 8).map((t) => (
                <li key={t.href}>
                  <a href={t.href} className="hover:text-white transition-colors">
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">{dict.corporate}</h3>
            <ul className="space-y-2 text-sm text-white/75">
              <li><a href={`/${locale}/hakkimizda`} className="hover:text-white">{dict.about}</a></li>
              <li><a href={`/${locale}/blog`} className="hover:text-white">{dict.blog}</a></li>
              <li><a href={`/${locale}/randevu`} className="hover:text-white">{dict.appointment}</a></li>
              <li><a href={`/${locale}/instagram`} className="hover:text-white">{dict.instagram}</a></li>
              <li><a href={`/${locale}/kvkk`} className="hover:text-white">{dict.kvkk}</a></li>
              <li><a href={`/${locale}/cerez-politikasi`} className="hover:text-white">{dict.cookies}</a></li>
              <li><a href={`/${locale}/kurumsal-bilgiler`} className="hover:text-white">{dict.corporate}</a></li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <h3 className="text-white font-semibold mb-4">{dict.contact}</h3>
            <p className="flex items-start gap-2.5 text-white/80">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-teal-300" />
              <span>{site.address}</span>
            </p>
            <p className="flex items-center gap-2.5 text-white/80">
              <Phone className="w-4 h-4 shrink-0 text-teal-300" />
              <span dir="ltr">
                <a href={`tel:${site.phone_primary.replace(/\s+/g, '')}`} className="hover:text-white">{site.phone_primary}</a>
                {site.phone_secondary && (
                  <>
                    {' / '}
                    <a href={`tel:${site.phone_secondary.replace(/\s+/g, '')}`} className="hover:text-white">{site.phone_secondary}</a>
                  </>
                )}
              </span>
            </p>
            <p className="flex items-center gap-2.5 text-white/80">
              <Mail className="w-4 h-4 shrink-0 text-teal-300" />
              <a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a>
            </p>
            <p className="flex items-start gap-2.5 text-white/80">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-teal-300" />
              <span>{site.working_hours}</span>
            </p>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <span>© {year} {site.name}. {dict.allRights}</span>
            <div className="flex flex-wrap items-center gap-4">
              <CookiePrefsButton label={PREFS_LABEL[locale] || PREFS_LABEL.tr} />
              <a href="/sitemap.xml" className="hover:text-white">Sitemap</a>
              <a href="/llms.txt" className="hover:text-white">llms.txt</a>
              <a href={`/${locale}/feed.xml`} className="hover:text-white">RSS</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp / Call CTA */}
      {site.whatsapp_number && (
        <div className="fixed bottom-5 end-5 z-30 flex flex-col gap-2.5">
          <a
            href={`https://wa.me/${site.whatsapp_number.replace(/\D/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={dict.whatsapp}
            className="w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
          >
            <MessageCircle className="w-6 h-6" />
          </a>
          <a
            href={`tel:${site.phone_primary.replace(/\s+/g, '')}`}
            aria-label={dict.callNow}
            className="w-12 h-12 rounded-full bg-brand-primary hover:bg-brand-accent text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 md:hidden"
          >
            <Phone className="w-5 h-5" />
          </a>
        </div>
      )}
    </>
  );
}
