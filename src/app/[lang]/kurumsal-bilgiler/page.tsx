import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPageByPath } from '@/lib/db';
import { getRequestSite } from '@/lib/site';
import { buildPageMetadata, getDefaultAlternatesForGroup, isValidLocale } from '@/lib/page-helpers';
import { LegalPageView } from '@/components/LegalPageView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isValidLocale(lang)) return {};
  const { site } = await getRequestSite();
  const page = getPageByPath(site.id, `/${lang}/kurumsal-bilgiler`);
  if (!page) return {};
  return buildPageMetadata(site, page, getDefaultAlternatesForGroup(site.id, page.translation_group));
}

export default async function CorporatePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  return <LegalPageView locale={lang} slug="kurumsal-bilgiler" />;
}
