export type Locale = 'tr' | 'en' | 'de' | 'ar';

export const SUPPORTED_LOCALES: Locale[] = ['tr', 'en', 'de', 'ar'];

export interface SeoSettings {
  indexnowKey?: string;
  googleIndexingSaJson?: string;
  websubEnabled?: boolean;
  aiProvider?: 'gemini' | 'openai' | 'custom';
  aiApiKey?: string;
  aiModel?: string;
  aiBaseUrl?: string;
  dailyPublishEnabled?: boolean;
  publishHour?: number; // 0-23 in publishTimezone
  publishTimezone?: string;
  autoPublish?: boolean;
  webhookUrl?: string;
  llmsIntro?: string;
  twitterHandle?: string;
  googleSiteVerification?: string; // meta token (Search Console)
  googleVerificationFile?: string; // e.g. google1234abcd.html
  bingVerification?: string;
  yandexVerification?: string;
  ga4Id?: string; // G-XXXXXXX
  adsId?: string; // AW-XXXXXXXXX
  gtmId?: string; // GTM-XXXXXXX
  crmFormUrl?: string; // e.g. https://saatci.asb.web.tr/f/{token}
}

export interface Site {
  id: number;
  slug: string;
  name: string;
  legal_name: string;
  primary_domain: string;
  is_default: number;
  default_locale: Locale;
  enabled_locales: string; // JSON array
  brand_primary: string;
  brand_accent: string;
  logo_path: string;
  phone_primary: string;
  phone_secondary: string;
  whatsapp_number: string;
  email: string;
  address: string;
  city: string;
  district: string;
  geo_lat: number;
  geo_lng: number;
  working_hours: string;
  certificate_no: string;
  tax_office: string;
  tax_no: string;
  instagram_url: string;
  maps_url: string;
  seo_settings_json: string;
  created_at: string;
  updated_at: string;
}

export interface SiteDomain {
  id: number;
  site_id: number;
  hostname: string;
  redirect_to_primary: number;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface PageRecord {
  id: number;
  site_id: number;
  locale: Locale;
  page_type: string;
  translation_group: string;
  path: string;
  slug: string;
  seo_title: string;
  meta_description: string;
  h1: string;
  in_sitemap: number;
  cover_image: string;
  images_json: string;
  word_count: number;
  markdown_content: string;
  html_content: string;
  plain_text: string;
  faq_json: string;
  seo_score: number;
  updated_at: string;
}

export interface BlogPostRecord {
  id: number;
  site_id: number;
  translation_group: string;
  locale: Locale;
  slug: string;
  path: string;
  status: 'published' | 'draft';
  published_at: string;
  updated_at: string;
  h1: string;
  seo_title: string;
  meta_description: string;
  geo_summary: string;
  cover_image: string;
  cover_alt: string;
  word_count: number;
  html_content: string;
  plain_text: string;
  faq_json: string;
  sources_json: string;
  seo_score: number;
  in_sitemap: number;
  is_ai_generated: number;
}

export interface RedirectRecord {
  id: number;
  site_id: number;
  source_path: string;
  target_path: string;
  status_code: number;
  hits: number;
  created_at: string;
}

export interface MediaAssetRecord {
  id: number;
  site_id: number;
  category: string;
  local_path: string;
  public_url: string;
  original_url: string;
  size_kb: number;
  alt_text: string;
  created_at: string;
}

export interface ContentTopicRecord {
  id: number;
  site_id: number;
  topic_tr: string;
  primary_keyword: string;
  category: string;
  intent: string;
  priority: number;
  status: 'pending' | 'processing' | 'published' | 'failed';
  translation_group: string;
  error_message: string;
  scheduled_for: string;
  published_at: string;
  created_at: string;
}

export interface IndexingLogRecord {
  id: number;
  site_id: number;
  url: string;
  channel: 'indexnow' | 'google_indexing' | 'websub' | 'llms_refresh' | 'webhook';
  status: 'success' | 'skipped' | 'error';
  http_status: number;
  response_body: string;
  created_at: string;
}

export interface LeadRecord {
  id: number;
  site_id: number;
  locale: string;
  source_page: string;
  full_name: string;
  phone: string;
  email: string;
  country: string;
  doctor_slug: string;
  preferred_date: string;
  treatment_interest: string;
  message: string;
  kvkk_accepted: number;
  status: 'new' | 'contacted' | 'booked' | 'archived';
  crm_status?: string;
  crm_response?: string;
  created_at: string;
}

export interface CronRunRecord {
  id: number;
  site_id: number;
  job_type: string;
  status: string;
  summary: string;
  started_at: string;
  finished_at: string;
}
