import type { Metadata } from 'next';
import { getDb, getPageAlternates, getPagesByType } from './db';
import { buildAbsoluteUrl, encodePathSegments } from './site';
import { buildHreflangMap } from './seo';
import type { BlogPostRecord, Locale, PageRecord, Site } from './types';

export function buildPageMetadata(
  site: Site,
  page: PageRecord,
  alternates: Array<{ locale: string; path: string }>
): Metadata {
  const origin = `https://${site.primary_domain}`;
  const canonical = buildAbsoluteUrl(origin, page.path);
  const languages = buildHreflangMap(origin, alternates, site.default_locale);

  return {
    title: page.seo_title || `${page.h1} | ${site.name}`,
    description: page.meta_description || undefined,
    alternates: {
      canonical,
      languages,
    },
    openGraph: {
      title: page.seo_title || page.h1,
      description: page.meta_description || undefined,
      url: canonical,
      siteName: site.name,
      locale: page.locale,
      type: 'website',
      images: page.cover_image
        ? [{ url: `${origin}${encodePathSegments(page.cover_image)}`, alt: page.h1 }]
        : [{ url: `${origin}/images/about/clinic-room.jpg`, alt: site.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: page.seo_title || page.h1,
      description: page.meta_description || undefined,
    },
    robots:
      page.page_type === 'kurumsal_yasal'
        ? { index: true, follow: true }
        : { index: true, follow: true, 'max-image-preview': 'large' },
  };
}

export function buildBlogMetadata(
  site: Site,
  post: BlogPostRecord,
  alternates: Array<{ locale: string; path: string }>
): Metadata {
  const origin = `https://${site.primary_domain}`;
  const canonical = buildAbsoluteUrl(origin, post.path);
  const languages = buildHreflangMap(origin, alternates, site.default_locale);

  return {
    title: post.seo_title || `${post.h1} | ${site.name}`,
    description: post.meta_description || post.geo_summary || undefined,
    alternates: {
      canonical,
      languages,
    },
    openGraph: {
      title: post.seo_title || post.h1,
      description: post.meta_description || post.geo_summary || undefined,
      url: canonical,
      siteName: site.name,
      locale: post.locale,
      type: 'article',
      publishedTime: post.published_at || undefined,
      modifiedTime: post.updated_at || post.published_at || undefined,
      images: post.cover_image
        ? [{ url: `${origin}${encodePathSegments(post.cover_image)}`, alt: post.cover_alt || post.h1 }]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.seo_title || post.h1,
      description: post.meta_description || post.geo_summary || undefined,
    },
  };
}

export function getLangLinksMap(
  alternates: Array<{ locale: string; path: string }>
): Record<Locale, string> {
  const out: Record<Locale, string> = {
    tr: '/tr',
    en: '/en',
    de: '/de',
    ar: '/ar',
  };
  for (const a of alternates) {
    if (a.locale === 'tr' || a.locale === 'en' || a.locale === 'de' || a.locale === 'ar') {
      out[a.locale] = encodePathSegments(a.path);
    }
  }
  return out;
}

export function getHeaderTreatments(siteId: number, locale: Locale): Array<{ href: string; label: string }> {
  const rows = getPagesByType(siteId, locale, 'tedavi');
  return rows.map((r) => ({
    href: encodePathSegments(r.path),
    label: r.h1,
  }));
}

export function getDefaultAlternatesForGroup(siteId: number, group: string) {
  return getPageAlternates(siteId, group).map((p) => ({ locale: p.locale, path: p.path }));
}

export function getDoctorsList(siteId: number, locale: Locale): PageRecord[] {
  return getPagesByType(siteId, locale, 'hekim');
}

export function getAllTreatments(siteId: number, locale: Locale): PageRecord[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM pages WHERE site_id = ? AND locale = ? AND page_type = 'tedavi' ORDER BY path ASC")
    .all(siteId, locale) as PageRecord[];
}

export function isValidLocale(lang: string): lang is Locale {
  return lang === 'tr' || lang === 'en' || lang === 'de' || lang === 'ar';
}
