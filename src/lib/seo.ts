import type { BlogPostRecord, FaqItem, Locale, PageRecord, Site } from './types';
import { buildAbsoluteUrl, encodePathSegments } from './site';

export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(text: string): number {
  const clean = stripHtml(text);
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export function extractFaqsFromHtml(html: string): FaqItem[] {
  if (!html) return [];
  const faqs: FaqItem[] = [];
  // Match FAQ section headers across TR, EN, DE, AR
  const faqHeaderRegex = /<h2[^>]*>[^<]*(?:sık\s*sorulan|sorulan\s*sorular|faq|frequently\s*asked|häufig|fragen|الأسئلة\s*الشائعة|أسئلة\s*شائعة|aklınızdaki\s*ilk\s*sorular|your\s*first\s*questions|randevunuzu\s*planlarken)[^<]*<\/h2>([\s\S]*?)(?=<h2[^>]*>|$)/gi;
  let match: RegExpExecArray | null;
  while ((match = faqHeaderRegex.exec(html)) !== null) {
    const section = match[1];
    const qaRegex = /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
    let qa: RegExpExecArray | null;
    while ((qa = qaRegex.exec(section)) !== null) {
      const q = stripHtml(qa[1]).replace(/^["“]|["”]$/g, '').trim();
      const a = stripHtml(qa[2]).trim();
      if (q.length > 6 && a.length > 12) {
        faqs.push({ question: q, answer: a });
      }
    }
  }
  return faqs.slice(0, 12);
}

export interface SeoScoreInput {
  seoTitle?: string;
  metaDescription?: string;
  h1?: string;
  htmlContent?: string;
  wordCount?: number;
  coverImage?: string;
  coverAlt?: string;
  geoSummary?: string;
  faqs?: FaqItem[];
}

export function calculateSeoGeoScore(input: SeoScoreInput): number {
  let score = 0;
  const titleLen = (input.seoTitle || '').trim().length;
  const metaLen = (input.metaDescription || '').trim().length;
  const h1 = (input.h1 || '').trim();
  const html = input.htmlContent || '';
  const words = input.wordCount ?? countWords(html);

  // Title (15)
  if (titleLen >= 35 && titleLen <= 68) score += 15;
  else if (titleLen >= 20) score += 9;

  // Meta description (15)
  if (metaLen >= 100 && metaLen <= 165) score += 15;
  else if (metaLen >= 60) score += 9;

  // H1 (10)
  if (h1.length >= 10) score += 10;

  // Word count (15)
  if (words >= 450) score += 15;
  else if (words >= 300) score += 11;
  else if (words >= 150) score += 6;

  // Heading hierarchy H2 (10)
  if (/<h2\b/i.test(html)) score += 10;

  // Lists or tables for GEO scannability (10)
  if (/<table\b/i.test(html)) score += 6;
  if (/<ul\b|<ol\b/i.test(html)) score += 4;

  // FAQ section (10)
  const faqs = input.faqs ?? extractFaqsFromHtml(html);
  if (faqs.length >= 2) score += 10;
  else if (faqs.length === 1) score += 5;

  // Internal + external links (10)
  if (/href="\/(tr|en|de|ar)\//i.test(html)) score += 5;
  if (/href="https?:\/\//i.test(html)) score += 5;

  // Media + alt (5)
  if (input.coverImage) score += 3;
  if (input.coverAlt && input.coverAlt.length >= 10) score += 2;

  // Bonus GEO direct answer
  if (input.geoSummary && input.geoSummary.trim().length >= 50) score = Math.min(100, score + 5);

  return Math.min(100, score);
}

export function buildHreflangMap(
  origin: string,
  alternates: Array<{ locale: string; path: string }>,
  defaultLocale: Locale = 'tr'
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const alt of alternates) {
    map[alt.locale] = buildAbsoluteUrl(origin, alt.path);
  }
  const def = alternates.find((a) => a.locale === defaultLocale) || alternates[0];
  if (def) {
    map['x-default'] = buildAbsoluteUrl(origin, def.path);
  }
  return map;
}

export function buildClinicJsonLd(site: Site, origin: string) {
  const sameAs: string[] = [];
  if (site.instagram_url) sameAs.push(site.instagram_url);
  if (site.maps_url) sameAs.push(site.maps_url);

  return {
    '@type': ['Dentist', 'MedicalClinic'],
    '@id': `${origin}/#clinic`,
    name: site.name,
    legalName: site.legal_name || site.name,
    url: origin,
    logo: `${origin}${site.logo_path || '/images/brand/logo-v2.png'}`,
    image: `${origin}/images/about/clinic-room.jpg`,
    telephone: site.phone_primary,
    email: site.email,
    medicalSpecialty: [
      'OralAndMaxillofacialSurgery',
      'Dentistry',
      'Implantology',
      'Orthodontics',
      'Periodontology',
      'PediatricDentistry',
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address,
      addressLocality: site.district || 'Maltepe',
      addressRegion: site.city || 'İstanbul',
      postalCode: '34844',
      addressCountry: 'TR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: site.geo_lat,
      longitude: site.geo_lng,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:30',
        closes: '19:30',
      },
    ],
    availableLanguage: ['Turkish', 'English', 'German', 'Arabic'],
    ...(site.certificate_no
      ? {
          hasCredential: {
            '@type': 'EducationalOccupationalCredential',
            credentialCategory: 'International Health Tourism Authorization Certificate',
            identifier: site.certificate_no,
          },
        }
      : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function buildBreadcrumbJsonLd(
  origin: string,
  items: Array<{ name: string; path: string }>
) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildAbsoluteUrl(origin, item.path),
    })),
  };
}

export function buildPageJsonLdGraph(
  site: Site,
  origin: string,
  page: PageRecord,
  breadcrumbs: Array<{ name: string; path: string }>
) {
  const canonical = buildAbsoluteUrl(origin, page.path);
  const graph: Record<string, unknown>[] = [
    buildClinicJsonLd(site, origin),
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      url: origin,
      name: site.name,
      inLanguage: ['tr', 'en', 'de', 'ar'],
      publisher: { '@id': `${origin}/#clinic` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/${page.locale}/blog?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: page.seo_title || page.h1,
      description: page.meta_description,
      inLanguage: page.locale,
      isPartOf: { '@id': `${origin}/#website` },
      about: { '@id': `${origin}/#clinic` },
    },
    buildBreadcrumbJsonLd(origin, breadcrumbs),
  ];

  if (page.page_type === 'tedavi') {
    graph.push({
      '@type': 'MedicalProcedure',
      name: page.h1,
      description: page.meta_description,
      url: canonical,
      procedureType: 'http://schema.org/NoninvasiveProcedure',
      ...(page.cover_image ? { image: `${origin}${encodePathSegments(page.cover_image)}` } : {}),
    });
  } else if (page.page_type === 'hekim') {
    graph.push({
      '@type': 'Physician',
      name: page.h1,
      description: page.meta_description,
      url: canonical,
      worksFor: { '@id': `${origin}/#clinic` },
      medicalSpecialty: 'Dentistry',
      ...(page.cover_image ? { image: `${origin}${encodePathSegments(page.cover_image)}` } : {}),
    });
  }

  let faqs: FaqItem[] = [];
  try {
    faqs = JSON.parse(page.faq_json || '[]');
  } catch {
    faqs = [];
  }
  if (faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildBlogJsonLdGraph(
  site: Site,
  origin: string,
  post: BlogPostRecord,
  breadcrumbs: Array<{ name: string; path: string }>
) {
  const canonical = buildAbsoluteUrl(origin, post.path);
  const graph: Record<string, unknown>[] = [
    buildClinicJsonLd(site, origin),
    buildBreadcrumbJsonLd(origin, breadcrumbs),
    {
      '@type': 'MedicalWebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: post.seo_title || post.h1,
      description: post.meta_description,
      inLanguage: post.locale,
      datePublished: post.published_at || undefined,
      dateModified: post.updated_at || post.published_at || undefined,
      publisher: { '@id': `${origin}/#clinic` },
    },
    {
      '@type': 'Article',
      '@id': `${canonical}#article`,
      mainEntityOfPage: canonical,
      headline: post.h1,
      description: post.geo_summary || post.meta_description,
      inLanguage: post.locale,
      wordCount: post.word_count || undefined,
      datePublished: post.published_at || undefined,
      dateModified: post.updated_at || post.published_at || undefined,
      author: {
        '@type': 'Person',
        name: 'Dr. Dt. Mustafa Saatçi',
        jobTitle: 'Oral and Maxillofacial Surgeon',
        worksFor: { '@id': `${origin}/#clinic` },
      },
      publisher: { '@id': `${origin}/#clinic` },
      ...(post.cover_image ? { image: [`${origin}${encodePathSegments(post.cover_image)}`] } : {}),
    },
  ];

  let faqs: FaqItem[] = [];
  try {
    faqs = JSON.parse(post.faq_json || '[]');
  } catch {
    faqs = [];
  }
  if (faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
