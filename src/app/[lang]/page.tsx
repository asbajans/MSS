import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight, ShieldCheck, Microscope, Plane, Calendar, MapPin, Phone, Clock, CheckCircle2 } from 'lucide-react';
import { getPageByPath, getRecentBlogs } from '@/lib/db';
import { getRequestSite, encodePathSegments } from '@/lib/site';
import { getHomeCopy, getHomeImages, getSiteDict } from '@/lib/texts';
import { buildPageJsonLdGraph } from '@/lib/seo';
import {
  buildPageMetadata,
  getAllTreatments,
  getDefaultAlternatesForGroup,
  getDoctorsList,
  isValidLocale,
} from '@/lib/page-helpers';
import { PageShell } from '@/components/PageShell';
import { HomeTopicSearch } from '@/components/HomeTopicSearch';
import { FaqAccordion } from '@/components/FaqAccordion';
import { JsonLd } from '@/components/JsonLd';
import type { FaqItem, Locale } from '@/lib/types';

export const dynamic = 'force-dynamic';


export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const page = getPageByPath(site.id, `/${lang}`);
  if (!page) return {};
  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  return buildPageMetadata(site, page, alts);
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const { site } = await getRequestSite();
  const origin = `https://${site.primary_domain}`;
  const dict = getSiteDict(site.id, locale);
  const copy = getHomeCopy(site.id, locale);
  const imgs = getHomeImages(site.id, locale);

  const page = getPageByPath(site.id, `/${locale}`);
  if (!page) notFound();

  const alts = getDefaultAlternatesForGroup(site.id, page.translation_group);
  const treatments = getAllTreatments(site.id, locale);
  const doctors = getDoctorsList(site.id, locale);
  const { items: latestBlogs } = getRecentBlogs(site.id, locale, 3, 0);

  let faqs: FaqItem[] = [];
  try {
    faqs = JSON.parse(page.faq_json || '[]');
  } catch {
    faqs = [];
  }

  const jsonLd = buildPageJsonLdGraph(site, origin, page, [{ name: dict.home, path: `/${locale}` }]);

  return (
    <PageShell site={site} locale={locale} alternates={alts}>
      <JsonLd data={jsonLd} />

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F4F8F9] via-white to-[#EDF4F2] border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-6 pt-12 pb-0 lg:pt-16 lg:pb-0 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center lg:items-end">
          <div className="lg:col-span-7 space-y-6 pb-8 lg:pb-16">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-4 py-1.5 text-xs font-semibold text-brand-primary shadow-sm">
              <ShieldCheck className="w-4 h-4 text-brand-accent" />
              <span>{copy.eyebrow}</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-brand-primary leading-[1.1]">
              {page.h1}
            </h1>
            <p className="text-lg text-slate-600 leading-relaxed max-w-2xl">
              {copy.heroSub}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`/${locale}/randevu`}
                className="inline-flex items-center gap-2 rounded-full bg-brand-primary hover:bg-brand-accent text-white font-semibold px-7 py-3.5 transition-colors shadow-md"
              >
                <Calendar className="w-4 h-4" />
                {dict.bookAppointment}
              </a>
              <a
                href={`/${locale}/tedaviler`}
                className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-slate-50 text-brand-primary border border-slate-300 font-semibold px-7 py-3.5 transition-colors"
              >
                {dict.exploreTreatments}
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-4">
              <img src="/images/badges/ministry.webp" alt="Ministry of Health" className="h-10 w-auto object-contain brightness-0 opacity-70 hover:opacity-100 transition-opacity" />
              <img src="/images/badges/slow-dentistry.webp" alt="Slow Dentistry" className="h-10 w-auto object-contain brightness-0 opacity-70 hover:opacity-100 transition-opacity" />
              <img src="/images/badges/aacd.webp" alt="AACD" className="h-10 w-auto object-contain brightness-0 opacity-70 hover:opacity-100 transition-opacity" />
            </div>
          </div>

          <div className="lg:col-span-5 relative flex items-end justify-center">
            <img
              src={imgs['img.hero']}
              alt={page.h1}
              className="w-full max-w-[520px] mx-auto h-auto object-contain block"
            />
          </div>
        </div>
      </section>

      {/* TOPIC SELECTOR + SEARCH */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl font-bold text-brand-primary">{copy.topicsTitle}</h2>
          <p className="text-slate-600 mt-2">{copy.topicsSub}</p>
        </div>
        <HomeTopicSearch
          locale={locale}
          placeholder={dict.searchPlaceholder}
          buttonText={dict.searchButton}
          topics={copy.topics.map((t) => {
            const topicImageMap: Record<string, string> = {
              '01': '/images/treatments/implant.jpg',
              '02': '/images/treatments/periodontology.png',
              '03': '/images/treatments/whitening-care-v1.webp',
              '04': '/images/treatments/pedodontics.jpg',
              '05': '/images/treatments/orthodontics.jpg',
              '06': '/images/treatments/jaw-surgery.jpg',
            };
            return {
              number: t.number,
              label: t.label,
              href: encodePathSegments(t.slug),
              image: topicImageMap[t.number] || '/images/about/clinic-room.jpg',
            };
          })}
        />
      </section>

      {/* 12 TREATMENTS GRID */}
      <section className="bg-white border-y border-slate-200/80 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">{dict.treatments}</span>
              <h2 className="text-3xl font-bold text-brand-primary mt-1">{copy.treatmentsTitle}</h2>
            </div>
            <a href={`/${locale}/tedaviler`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:text-brand-primary">
              {dict.exploreTreatments}
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {treatments.map((t) => (
              <a
                key={t.id}
                href={encodePathSegments(t.path)}
                className="group rounded-2xl border border-slate-200 bg-[#FAF9F6] overflow-hidden hover:border-brand-accent hover:shadow-lg transition-all flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={t.cover_image || '/images/about/clinic-room.jpg'}
                    alt={t.h1}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-brand-primary group-hover:text-brand-accent transition-colors text-base">
                    {t.h1}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed flex-1">
                    {t.meta_description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-accent">
                    {dict.viewDetails}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* DOCTORS */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">{copy.doctorsEyebrow}</span>
            <h2 className="text-3xl font-bold text-brand-primary mt-1">{copy.doctorsTitle}</h2>
          </div>
          <a href={`/${locale}/hakkimizda`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:text-brand-primary">
            {dict.meetAllDoctors}
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {doctors.map((d) => (
            <a
              key={d.id}
              href={encodePathSegments(d.path)}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-xl transition-all"
            >
              <div className="aspect-[4/4] bg-gradient-to-b from-slate-100 to-slate-200 overflow-hidden">
                <img
                  src={d.cover_image || '/images/about/doctors/mustafa-saatci-v2.png'}
                  alt={d.h1}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-brand-primary">{d.h1}</h3>
                <p className="text-sm text-slate-600 mt-2 line-clamp-3 leading-relaxed">{d.meta_description}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent">
                  {dict.doctorProfile}
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* FIRST VISIT STEPS */}
      <section className="bg-brand-primary text-white py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-300">{copy.stepsEyebrow}</span>
            <h2 className="text-3xl font-bold mt-1">{copy.stepsTitle}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {copy.steps.map((s) => (
              <div key={s.num} className="rounded-2xl bg-white/10 border border-white/15 p-6 backdrop-blur-sm">
                <div className="text-3xl font-bold text-teal-300/90 mb-3">{s.num}</div>
                <h3 className="text-lg font-semibold mb-2">{s.title}</h3>
                <p className="text-sm text-white/80 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* IMPLANT JOURNEY + CLINIC GALLERY */}
      <section className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <h2 className="text-3xl font-bold text-brand-primary">{copy.implantTitle}</h2>
          <p className="text-slate-600 leading-relaxed">{copy.implantSub}</p>
          <p className="text-xs text-slate-500 border-s-2 border-brand-accent ps-3">{dict.medicalDisclaimer}</p>
          <div className="pt-2">
            <a
              href={encodePathSegments(`/${locale}/tedaviler/diş-implantı-tedavisi`)}
              className="inline-flex items-center gap-2 rounded-full bg-brand-primary hover:bg-brand-accent text-white text-sm font-semibold px-6 py-3 transition-colors"
            >
              {dict.viewDetails}
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
        <div className="lg:col-span-6">
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-lg">
            <img
              src={imgs['img.implantGif']}
              alt={copy.implantTitle}
              className="w-full h-auto object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* DIGITAL LAB */}
      <section className="bg-white border-y border-slate-200/80 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-accent">
                <Microscope className="w-4 h-4" />
                {copy.labEyebrow}
              </span>
              <h2 className="text-3xl font-bold text-brand-primary mt-1">{copy.labTitle}</h2>
              <p className="text-slate-600 mt-2">{copy.labSub}</p>
            </div>
            <div className="flex items-center gap-4">
              <img src="/images/home/lab/logos/straumann.webp" alt="Straumann" className="h-6 w-auto opacity-80" />
              <img src="/images/home/lab/logos/nobel-biocare.webp" alt="Nobel Biocare" className="h-6 w-auto opacity-80" />
              <img src="/images/home/lab/logos/ivoclar.webp" alt="Ivoclar" className="h-6 w-auto opacity-80" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {copy.labCards.map((c) => (
              <div key={c.title} className="rounded-2xl border border-slate-200 bg-[#FAF9F6] overflow-hidden">
                <img src={c.img} alt={c.title} className="w-full h-44 object-cover" loading="lazy" />
                <div className="p-5">
                  <h3 className="font-bold text-brand-primary">{c.title}</h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{c.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CLINIC PHOTOS */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">{copy.clinicEyebrow}</span>
          <h2 className="text-3xl font-bold text-brand-primary mt-1">{copy.clinicTitle}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <img src={imgs['img.clinic1']} alt="Clinic room" className="w-full h-72 object-cover rounded-2xl shadow-sm" loading="lazy" />
          <img src={imgs['img.clinic2']} alt="Waiting area" className="w-full h-72 object-cover rounded-2xl shadow-sm" loading="lazy" />
          <img src={imgs['img.clinic3']} alt="Dental equipment" className="w-full h-72 object-cover rounded-2xl shadow-sm" loading="lazy" />
        </div>
      </section>

      {/* INTERNATIONAL HEALTH TOURISM */}
      <section className="bg-gradient-to-br from-[#F0F7F6] to-[#EBF2F5] border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-accent">
              <Plane className="w-4 h-4" />
              {copy.intlEyebrow}
            </span>
            <h2 className="text-3xl font-bold text-brand-primary mt-1">{copy.intlTitle}</h2>
            <p className="text-slate-600 mt-2">{copy.intlSub}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {copy.intlSteps.map((st) => (
              <div key={st.num} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
                <div className="inline-flex items-center gap-2 text-brand-accent font-bold text-sm mb-3">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{st.num}</span>
                </div>
                <h3 className="text-lg font-bold text-brand-primary mb-2">{st.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LATEST BLOG GUIDES */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">{copy.blogEyebrow}</span>
            <h2 className="text-3xl font-bold text-brand-primary mt-1">{copy.blogTitle}</h2>
          </div>
          <a href={`/${locale}/blog`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:text-brand-primary">
            {dict.viewAllArticles}
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {latestBlogs.map((b) => (
            <a
              key={b.id}
              href={encodePathSegments(b.path)}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-lg transition-all flex flex-col"
            >
              {b.cover_image && (
                <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                  <img
                    src={b.cover_image}
                    alt={b.cover_alt || b.h1}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-xs font-medium text-slate-400 mb-2">{b.published_at}</div>
                <h3 className="font-bold text-brand-primary group-hover:text-brand-accent transition-colors leading-snug">
                  {b.h1}
                </h3>
                <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">{b.meta_description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-accent">
                  {dict.readMore}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </a>
          ))}
        </div>

        <FaqAccordion items={faqs} title={dict.faqTitle} />
      </section>

      {/* VISIT / CONTACT CARD */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="rounded-3xl bg-brand-primary text-white p-8 md:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-3xl font-bold">{copy.visitTitle}</h2>
            <p className="text-white/80 max-w-xl">{copy.visitSub}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`/${locale}/randevu`}
                className="inline-flex items-center gap-2 rounded-full bg-brand-accent hover:bg-teal-500 text-white font-semibold px-6 py-3 transition-colors"
              >
                <Calendar className="w-4 h-4" />
                {dict.appointment}
              </a>
              <a
                href={site.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold px-6 py-3 transition-colors"
              >
                <MapPin className="w-4 h-4" />
                {dict.directions}
              </a>
            </div>
          </div>
          <div className="lg:col-span-5 rounded-2xl bg-white/10 border border-white/15 p-6 space-y-3 text-sm">
            <p className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-teal-300" />
              <span>{site.address}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 shrink-0 text-teal-300" />
              <span dir="ltr">{site.phone_primary} / {site.phone_secondary}</span>
            </p>
            <p className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-teal-300" />
              <span>{site.working_hours}</span>
            </p>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
