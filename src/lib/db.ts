import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import type { Site, SeoSettings, PageRecord, BlogPostRecord, Locale } from './types';

export function getDataDir(): string {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return path.resolve(dir);
}

export function getMediaDir(): string {
  const dir = path.join(getDataDir(), 'media');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

const DB_PATH = path.join(getDataDir(), 'saatci.db');

declare global {
  // eslint-disable-next-line no-var
  var __saatciDb: Database.Database | undefined;
}

function initSchema(db: Database.Database) {
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  db.exec(`
    CREATE TABLE IF NOT EXISTS sites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      legal_name TEXT NOT NULL DEFAULT '',
      primary_domain TEXT NOT NULL UNIQUE,
      is_default INTEGER NOT NULL DEFAULT 0,
      default_locale TEXT NOT NULL DEFAULT 'tr',
      enabled_locales TEXT NOT NULL DEFAULT '["tr","en","de","ar"]',
      brand_primary TEXT NOT NULL DEFAULT '#1B3A4B',
      brand_accent TEXT NOT NULL DEFAULT '#0D9488',
      logo_path TEXT NOT NULL DEFAULT '/images/brand/logo-v2.png',
      phone_primary TEXT NOT NULL DEFAULT '',
      phone_secondary TEXT NOT NULL DEFAULT '',
      whatsapp_number TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT 'İstanbul',
      district TEXT NOT NULL DEFAULT 'Maltepe',
      geo_lat REAL NOT NULL DEFAULT 40.9247,
      geo_lng REAL NOT NULL DEFAULT 29.1310,
      working_hours TEXT NOT NULL DEFAULT '',
      certificate_no TEXT NOT NULL DEFAULT '',
      tax_office TEXT NOT NULL DEFAULT '',
      tax_no TEXT NOT NULL DEFAULT '',
      instagram_url TEXT NOT NULL DEFAULT '',
      maps_url TEXT NOT NULL DEFAULT '',
      seo_settings_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_domains (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      hostname TEXT NOT NULL UNIQUE,
      redirect_to_primary INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      locale TEXT NOT NULL,
      page_type TEXT NOT NULL,
      translation_group TEXT NOT NULL,
      path TEXT NOT NULL,
      slug TEXT NOT NULL DEFAULT '',
      seo_title TEXT NOT NULL DEFAULT '',
      meta_description TEXT NOT NULL DEFAULT '',
      h1 TEXT NOT NULL DEFAULT '',
      in_sitemap INTEGER NOT NULL DEFAULT 1,
      cover_image TEXT NOT NULL DEFAULT '',
      images_json TEXT NOT NULL DEFAULT '[]',
      word_count INTEGER NOT NULL DEFAULT 0,
      markdown_content TEXT NOT NULL DEFAULT '',
      html_content TEXT NOT NULL DEFAULT '',
      plain_text TEXT NOT NULL DEFAULT '',
      faq_json TEXT NOT NULL DEFAULT '[]',
      seo_score INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(site_id, path)
    );
    CREATE INDEX IF NOT EXISTS idx_pages_lookup ON pages(site_id, locale, page_type);
    CREATE INDEX IF NOT EXISTS idx_pages_group ON pages(site_id, translation_group);

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      translation_group TEXT NOT NULL,
      locale TEXT NOT NULL,
      slug TEXT NOT NULL,
      path TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      published_at TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT '',
      h1 TEXT NOT NULL DEFAULT '',
      seo_title TEXT NOT NULL DEFAULT '',
      meta_description TEXT NOT NULL DEFAULT '',
      geo_summary TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      cover_alt TEXT NOT NULL DEFAULT '',
      word_count INTEGER NOT NULL DEFAULT 0,
      html_content TEXT NOT NULL DEFAULT '',
      plain_text TEXT NOT NULL DEFAULT '',
      faq_json TEXT NOT NULL DEFAULT '[]',
      sources_json TEXT NOT NULL DEFAULT '[]',
      seo_score INTEGER NOT NULL DEFAULT 0,
      in_sitemap INTEGER NOT NULL DEFAULT 1,
      is_ai_generated INTEGER NOT NULL DEFAULT 0,
      UNIQUE(site_id, locale, slug)
    );
    CREATE INDEX IF NOT EXISTS idx_blog_path ON blog_posts(site_id, path);
    CREATE INDEX IF NOT EXISTS idx_blog_group ON blog_posts(site_id, translation_group);
    CREATE INDEX IF NOT EXISTS idx_blog_pub ON blog_posts(site_id, locale, status, published_at DESC);

    CREATE TABLE IF NOT EXISTS redirects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      source_path TEXT NOT NULL,
      target_path TEXT NOT NULL,
      status_code INTEGER NOT NULL DEFAULT 301,
      hits INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(site_id, source_path)
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      category TEXT NOT NULL DEFAULT '',
      local_path TEXT NOT NULL,
      public_url TEXT NOT NULL,
      original_url TEXT NOT NULL DEFAULT '',
      size_kb REAL NOT NULL DEFAULT 0,
      alt_text TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(site_id, public_url)
    );

    CREATE TABLE IF NOT EXISTS content_topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      topic_tr TEXT NOT NULL,
      primary_keyword TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'genel',
      intent TEXT NOT NULL DEFAULT 'informational',
      priority INTEGER NOT NULL DEFAULT 50,
      status TEXT NOT NULL DEFAULT 'pending',
      translation_group TEXT NOT NULL DEFAULT '',
      error_message TEXT NOT NULL DEFAULT '',
      scheduled_for TEXT NOT NULL DEFAULT '',
      published_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_topics_queue ON content_topics(site_id, status, priority DESC, id ASC);

    CREATE TABLE IF NOT EXISTS indexing_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      channel TEXT NOT NULL,
      status TEXT NOT NULL,
      http_status INTEGER NOT NULL DEFAULT 0,
      response_body TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_idxlogs_site ON indexing_logs(site_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      locale TEXT NOT NULL DEFAULT 'tr',
      source_page TEXT NOT NULL DEFAULT '',
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      doctor_slug TEXT NOT NULL DEFAULT '',
      preferred_date TEXT NOT NULL DEFAULT '',
      treatment_interest TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      kvkk_accepted INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_texts (
      site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
      locale TEXT NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (site_id, locale, key)
    );

    CREATE TABLE IF NOT EXISTS cron_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL DEFAULT 0,
      job_type TEXT NOT NULL,
      status TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      finished_at TEXT NOT NULL DEFAULT ''
    );
  `);

  // Safe migrations for existing SQLite volumes
  const leadCols = db.prepare('PRAGMA table_info(leads)').all() as Array<{ name: string }>;
  const hasCrmStatus = leadCols.some((c) => c.name === 'crm_status');
  const hasCrmResponse = leadCols.some((c) => c.name === 'crm_response');
  if (!hasCrmStatus) {
    db.exec("ALTER TABLE leads ADD COLUMN crm_status TEXT NOT NULL DEFAULT ''");
  }
  if (!hasCrmResponse) {
    db.exec("ALTER TABLE leads ADD COLUMN crm_response TEXT NOT NULL DEFAULT ''");
  }

  // Seed default Saatçi CRM form URL on primary site only if unset (undefined)
  const primarySite = db
    .prepare("SELECT id, seo_settings_json FROM sites WHERE slug = 'saatci-dental' OR is_default = 1 ORDER BY is_default DESC, id ASC LIMIT 1")
    .get() as { id: number; seo_settings_json: string } | undefined;
  if (primarySite) {
    try {
      const seo = JSON.parse(primarySite.seo_settings_json || '{}') as Record<string, unknown>;
      if (seo.crmFormUrl === undefined) {
        seo.crmFormUrl = 'https://saatci.asb.web.tr/f/k55uggEja8pRREPYBGe1cjpV';
        db.prepare('UPDATE sites SET seo_settings_json = ? WHERE id = ?').run(JSON.stringify(seo), primarySite.id);
      }
    } catch {
      // ignore malformed JSON
    }
  }
}

export function getDb(): Database.Database {
  if (!global.__saatciDb) {
    const db = new Database(DB_PATH);
    initSchema(db);
    global.__saatciDb = db;
  }
  return global.__saatciDb;
}

export function parseSeoSettings(site: Site): SeoSettings {
  try {
    return JSON.parse(site.seo_settings_json || '{}') as SeoSettings;
  } catch {
    return {};
  }
}

export function parseEnabledLocales(site: Site): Locale[] {
  try {
    const arr = JSON.parse(site.enabled_locales || '["tr","en","de","ar"]');
    if (Array.isArray(arr) && arr.length > 0) return arr as Locale[];
  } catch {
    // ignore
  }
  return ['tr', 'en', 'de', 'ar'];
}

export function getPageByPath(siteId: number, decodedPath: string): PageRecord | undefined {
  const db = getDb();
  const normalized = decodedPath === '/' ? '/' : decodedPath.replace(/\/+$/, '');
  return db
    .prepare('SELECT * FROM pages WHERE site_id = ? AND path = ?')
    .get(siteId, normalized) as PageRecord | undefined;
}

export function getPageAlternates(siteId: number, translationGroup: string): PageRecord[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM pages WHERE site_id = ? AND translation_group = ?')
    .all(siteId, translationGroup) as PageRecord[];
}

export function getPagesByType(siteId: number, locale: Locale, pageType: string): PageRecord[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM pages WHERE site_id = ? AND locale = ? AND page_type = ? ORDER BY path ASC')
    .all(siteId, locale, pageType) as PageRecord[];
}

export function getBlogBySlug(siteId: number, locale: Locale, rawSlug: string): BlogPostRecord | undefined {
  const db = getDb();
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    // keep raw
  }
  let post = db
    .prepare('SELECT * FROM blog_posts WHERE site_id = ? AND locale = ? AND slug = ? AND status = ?')
    .get(siteId, locale, decoded, 'published') as BlogPostRecord | undefined;
  if (!post) {
    post = db
      .prepare('SELECT * FROM blog_posts WHERE site_id = ? AND locale = ? AND lower(slug) = lower(?) AND status = ?')
      .get(siteId, locale, decoded, 'published') as BlogPostRecord | undefined;
  }
  return post;
}

export function getBlogAlternates(siteId: number, translationGroup: string): BlogPostRecord[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM blog_posts WHERE site_id = ? AND translation_group = ? AND status = ?')
    .all(siteId, translationGroup, 'published') as BlogPostRecord[];
}

export function getRecentBlogs(siteId: number, locale: Locale, limit = 12, offset = 0, search = ''): { items: BlogPostRecord[]; total: number } {
  const db = getDb();
  const q = search.trim();
  if (q) {
    const like = `%${q}%`;
    const totalRow = db
      .prepare(
        `SELECT COUNT(*) as c FROM blog_posts
         WHERE site_id = ? AND locale = ? AND status = 'published'
         AND (h1 LIKE ? OR meta_description LIKE ? OR plain_text LIKE ?)`
      )
      .get(siteId, locale, like, like, like) as { c: number };
    const items = db
      .prepare(
        `SELECT * FROM blog_posts
         WHERE site_id = ? AND locale = ? AND status = 'published'
         AND (h1 LIKE ? OR meta_description LIKE ? OR plain_text LIKE ?)
         ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?`
      )
      .all(siteId, locale, like, like, like, limit, offset) as BlogPostRecord[];
    return { items, total: totalRow.c };
  }
  const totalRow = db
    .prepare(
      `SELECT COUNT(*) as c FROM blog_posts
       WHERE site_id = ? AND locale = ? AND status = 'published'`
    )
    .get(siteId, locale) as { c: number };
  const items = db
    .prepare(
      `SELECT * FROM blog_posts
       WHERE site_id = ? AND locale = ? AND status = 'published'
       ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?`
    )
    .all(siteId, locale, limit, offset) as BlogPostRecord[];
  return { items, total: totalRow.c };
}

export function getRelatedBlogs(siteId: number, locale: Locale, excludeId: number, keywordText: string, limit = 4): BlogPostRecord[] {
  const db = getDb();
  const tokens = keywordText
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4)
    .slice(0, 4);
  if (tokens.length > 0) {
    const likeClauses = tokens.map(() => 'h1 LIKE ?').join(' OR ');
    const params = tokens.map((t) => `%${t}%`);
    const found = db
      .prepare(
        `SELECT * FROM blog_posts
         WHERE site_id = ? AND locale = ? AND status = 'published' AND id != ? AND (${likeClauses})
         ORDER BY published_at DESC LIMIT ?`
      )
      .all(siteId, locale, excludeId, ...params, limit) as BlogPostRecord[];
    if (found.length >= 2) return found;
  }
  return db
    .prepare(
      `SELECT * FROM blog_posts
       WHERE site_id = ? AND locale = ? AND status = 'published' AND id != ?
       ORDER BY published_at DESC LIMIT ?`
    )
    .all(siteId, locale, excludeId, limit) as BlogPostRecord[];
}
