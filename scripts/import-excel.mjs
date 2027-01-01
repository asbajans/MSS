import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import XLSX from 'xlsx';
import { marked } from 'marked';

const ROOT = process.cwd();
const EXCEL_PATH =
  process.env.EXCEL_SEED_PATH ||
  path.join(ROOT, 'Saatci-Dental-Site-Yedegi-ve-SEO-Haritasi-2026-12-14.xlsx');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const DB_PATH = path.join(DATA_DIR, 'saatci.db');

fs.mkdirSync(path.join(MEDIA_DIR, 'site'), { recursive: true });
fs.mkdirSync(path.join(MEDIA_DIR, 'blog'), { recursive: true });

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function safeDecode(str) {
  try {
    return decodeURIComponent(str || '');
  } catch {
    return str || '';
  }
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text) {
  const clean = stripHtml(text);
  return clean ? clean.split(/\s+/).filter(Boolean).length : 0;
}

function cleanEmailArtifact(text, email) {
  return String(text || '')
    .replace(/\\?\[email\s+protected\\?\]/gi, email)
    .replace(/\[email&#160;protected\]/gi, email);
}

function mapPackageImagePath(pkgPath) {
  const p = String(pkgPath || '').trim().replace(/^\/+/, '');
  if (!p) return '';
  if (p.startsWith('gorseller/site/')) return `/images/${p.slice('gorseller/site/'.length)}`;
  if (p.startsWith('gorseller/blog/')) return `/api/uploads/${p.slice('gorseller/blog/'.length)}`;
  return p.startsWith('/') ? p : `/${p}`;
}

function extractFaqs(html) {
  const faqs = [];
  const faqHeaderRegex =
    /<h2[^>]*>[^<]*(?:sık\s*sorulan|sorulan\s*sorular|faq|frequently\s*asked|häufig|fragen|الأسئلة\s*الشائعة|أسئلة\s*شائعة|aklınızdaki\s*ilk\s*sorular|your\s*first\s*questions|randevunuzu\s*planlarken)[^<]*<\/h2>([\s\S]*?)(?=<h2[^>]*>|$)/gi;
  let m;
  while ((m = faqHeaderRegex.exec(html || '')) !== null) {
    const qaRegex = /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
    let qa;
    while ((qa = qaRegex.exec(m[1])) !== null) {
      const q = stripHtml(qa[1]).replace(/^["“]|["”]$/g, '').trim();
      const a = stripHtml(qa[2]).trim();
      if (q.length > 6 && a.length > 12) faqs.push({ question: q, answer: a });
    }
  }
  return faqs.slice(0, 12);
}

function calcScore({ seoTitle, metaDescription, h1, htmlContent, wordCount, coverImage, coverAlt, faqs }) {
  let score = 0;
  const tl = String(seoTitle || '').trim().length;
  const ml = String(metaDescription || '').trim().length;
  if (tl >= 35 && tl <= 68) score += 15;
  else if (tl >= 20) score += 9;
  if (ml >= 100 && ml <= 165) score += 15;
  else if (ml >= 60) score += 9;
  if (String(h1 || '').trim().length >= 10) score += 10;
  const w = wordCount || countWords(htmlContent);
  if (w >= 450) score += 15;
  else if (w >= 300) score += 11;
  else if (w >= 150) score += 6;
  if (/<h2\b/i.test(htmlContent)) score += 10;
  if (/<table\b/i.test(htmlContent)) score += 6;
  if (/<ul\b|<ol\b/i.test(htmlContent)) score += 4;
  if (faqs.length >= 2) score += 10;
  else if (faqs.length === 1) score += 5;
  if (/href="\/(tr|en|de|ar)\//i.test(htmlContent)) score += 5;
  if (/href="https?:\/\//i.test(htmlContent)) score += 5;
  if (coverImage) score += 3;
  if (coverAlt && coverAlt.length >= 10) score += 2;
  return Math.min(100, score);
}

function initDb(db) {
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
}

const SEED_TOPICS = [
  { topic_tr: 'Maltepe implant sonrası ilk 7 gün beslenme ve ağız bakımı rehberi', kw: 'implant sonrası beslenme', cat: 'implant', p: 90 },
  { topic_tr: 'Zirkonyum mu E-max mı? Ön ve arka dişlerde materyal karşılaştırması', kw: 'zirkonyum mu emax mı', cat: 'kaplama', p: 88 },
  { topic_tr: 'Sinüs lifting işlemi nedir? Üst çenede kemik yetersizliğinde implant', kw: 'sinüs lifting', cat: 'cerrahi', p: 86 },
  { topic_tr: 'Yurt dışından İstanbul’da implant tedavisine gelirken konaklama ve randevu takvimi', kw: 'istanbul implant sağlık turizmi', cat: 'saglik-turizmi', p: 85 },
  { topic_tr: 'Şeffaf plak kullanımında sık yapılan 7 hata ve bakım önerileri', kw: 'şeffaf plak bakımı', cat: 'ortodonti', p: 82 },
  { topic_tr: 'Diş eti çekilmesinde yumuşak doku grefti nasıl değerlendirilir?', kw: 'diş eti grefti', cat: 'periodontoloji', p: 80 },
  { topic_tr: 'Lamina veneer öncesi diş aşındırması ne kadar yapılır?', kw: 'lamina diş aşındırma', cat: 'estetik', p: 79 },
  { topic_tr: 'İmplant üstü sabit ve hareketli protez arasındaki farklar', kw: 'implant üstü protez', cat: 'implant', p: 78 },
  { topic_tr: 'Çocuklarda 6 yaş dişi (birinci büyük azı) neden çok önemlidir?', kw: '6 yaş dişi bakımı', cat: 'pedodonti', p: 77 },
  { topic_tr: 'Peri-implantitis nedir? İmplant çevresi diş eti iltihabından korunma yolları', kw: 'peri-implantitis belirtileri', cat: 'implant', p: 76 },
  { topic_tr: 'Ağız içi 3D tarayıcı (CBCT) ve panoramik röntgen arasındaki farklar', kw: 'diş tomografisi cbct', cat: 'dijital', p: 75 },
  { topic_tr: 'Kanal tedavisi sonrası kaplama her zaman gerekli midir?', kw: 'kanal tedavisi sonrası kaplama', cat: 'kaplama', p: 74 },
  { topic_tr: 'Diş sıkma (bruksizm) kaynaklı baş ve çene ağrısı nasıl ayırt edilir?', kw: 'diş sıkma çene ağrısı', cat: 'cerrahi', p: 73 },
  { topic_tr: 'Hamilelikte diş tedavisi hangi dönemlerde planlanabilir?', kw: 'hamilelikte diş tedavisi', cat: 'bakim', p: 72 },
  { topic_tr: 'Gömülü 20 yaş dişi çekimi sonrası şişlik ve çene kısıtlılığı yönetimi', kw: '20 yaş dişi çekimi sonrası', cat: 'cerrahi', p: 71 },
  { topic_tr: 'Kompozit bonding mi porselen lamina mı? Küçük boşluklarda seçenekler', kw: 'bonding mi lamina mı', cat: 'estetik', p: 70 },
  { topic_tr: 'Diyabet hastalarında diş implantı ve iyileşme sürecinde nelere bakılır?', kw: 'diyabet diş implantı', cat: 'implant', p: 69 },
  { topic_tr: 'Tek seansta CAD/CAM kuron: Hangi vakalar uygundur?', kw: 'cad cam tek seans kuron', cat: 'dijital', p: 68 },
  { topic_tr: 'Diş taşı temizliği diş minesine zarar verir mi? Yaygın yanılgılar', kw: 'diş taşı temizliği zararlı mı', cat: 'periodontoloji', p: 67 },
  { topic_tr: 'Çapraz kapanış erken yaşta neden değerlendirilmelidir?', kw: 'çapraz kapanış tedavisi', cat: 'ortodonti', p: 66 },
  { topic_tr: 'İmplant markası seçerken pasaport ve yedek parça erişimi neden önemlidir?', kw: 'implant pasaportu nedir', cat: 'implant', p: 65 },
  { topic_tr: 'Ağız duşu (water flosser) diş ipinin yerini tutar mı?', kw: 'ağız duşu mu diş ipi mi', cat: 'bakim', p: 64 },
  { topic_tr: 'Pembe estetik (gingivektomi) sonrası iyileşme ve beslenme takvimi', kw: 'pembe estetik iyileşme', cat: 'estetik', p: 63 },
  { topic_tr: 'Süt dişi erken kaybında yer tutucu kullanılmazsa ne olur?', kw: 'yer tutucu süt dişi', cat: 'pedodonti', p: 62 },
  { topic_tr: 'All-on-4 sabit geçici protez temizliği nasıl yapılmalıdır?', kw: 'all on 4 temizlik', cat: 'implant', p: 61 },
  { topic_tr: 'Diş minesinde aşınma ve asit erozyonunu önleme rehberi', kw: 'diş minesi erozyonu', cat: 'bakim', p: 60 },
  { topic_tr: 'Ortodontik tedavi öncesinde çürük ve diş eti kontrolü', kw: 'ortodonti öncesi hazırlık', cat: 'ortodonti', p: 59 },
  { topic_tr: 'Maltepe’de acil diş apsesi ve yüz şişliğinde ilk yapılması gerekenler', kw: 'diş apsesi acil', cat: 'cerrahi', p: 58 },
  { topic_tr: 'Zirkonyum kaplama altında diş eti morarması olur mu?', kw: 'zirkonyum diş eti uyumu', cat: 'kaplama', p: 57 },
  { topic_tr: 'Kemik grefti (kemik tozu) çeşitleri ve iyileşme süreleri', kw: 'kemik grefti iyileşme', cat: 'implant', p: 56 },
  { topic_tr: 'Çene ucu estetiği (genioplasti) ve ortognatik cerrahi farkı', kw: 'genioplasti nedir', cat: 'cerrahi', p: 55 },
  { topic_tr: 'Ev tipi mi klinik tipi mi diş beyazlatma? Karşılaştırmalı rehber', kw: 'ev tipi klinik tipi beyazlatma', cat: 'estetik', p: 54 },
  { topic_tr: 'Çocuklarda parmak emme ve emzik alışkanlığının çene gelişimine etkisi', kw: 'parmak emme diş yapısı', cat: 'pedodonti', p: 53 },
  { topic_tr: 'Diş fırçası seçimi: Yumuşak kıllar ve elektrikli fırça karşılaştırması', kw: 'elektrikli diş fırçası', cat: 'bakim', p: 52 },
  { topic_tr: 'Kemik içi kist ve granulom takibinde radyografik kontrol', kw: 'diş kökü kisti', cat: 'cerrahi', p: 51 },
  { topic_tr: 'Sağlık turizminde ST-6075 gibi yetki belgesi neden kontrol edilmelidir?', kw: 'sağlık turizmi yetki belgesi diş', cat: 'saglik-turizmi', p: 50 },
  { topic_tr: 'Diş köprüsü mü implant mı? Komşu dişlerin korunması açısından değerlendirme', kw: 'köprü mü implant mı', cat: 'implant', p: 50 },
  { topic_tr: 'Yetişkinlerde şeffaf plak ile diastema (diş aralığı) kapatma', kw: 'diş aralığı şeffaf plak', cat: 'ortodonti', p: 49 },
  { topic_tr: 'Periodontitis ve kalp-diyabet ilişkisi: Bilimsel bulgular ne diyor?', kw: 'periodontitis sistemik sağlık', cat: 'periodontoloji', p: 48 },
  { topic_tr: 'Dijital gülüş tasarımında (DSD) mock-up prova süreci nasıl işler?', kw: 'dsd mock up prova', cat: 'dijital', p: 48 },
  { topic_tr: 'Ağız içi dikişlerin alınma zamanı ve dikiş bakımı', kw: 'diş çekimi dikiş bakımı', cat: 'cerrahi', p: 47 },
  { topic_tr: 'Kırık dolgu veya düşen kuron durumunda geçici koruma önerileri', kw: 'düşen kaplama ne yapılır', cat: 'kaplama', p: 47 },
  { topic_tr: 'Sigara kullanımının diş eti ve implant iyileşmesine etkileri', kw: 'sigara implant iyileşmesi', cat: 'implant', p: 46 },
  { topic_tr: 'Çene eklemi (TME) rahatsızlıklarında gece plağı kullanımı', kw: 'tme gece plağı', cat: 'cerrahi', p: 46 },
  { topic_tr: 'Renklenmiş tek ön diş için içten beyazlatma (devital bleaching) nedir?', kw: 'devital beyazlatma', cat: 'estetik', p: 45 },
  { topic_tr: 'Bebeklerde ilk diş çıkarma dönemi ve diş eti rahatlatma yöntemleri', kw: 'bebek diş çıkarma bakımı', cat: 'pedodonti', p: 45 },
  { topic_tr: 'Ortodonti sonrası sabit tel (lingual retainer) bakımı', kw: 'lingual retainer temizliği', cat: 'ortodonti', p: 44 },
  { topic_tr: 'İstanbul’da diş tedavisi sonrası ülkeye dönüşte online kontrol süreci', kw: 'diş tedavisi sonrası online takip', cat: 'saglik-turizmi', p: 44 },
  { topic_tr: 'Kök yüzeyi düzleştirme (küretaj) işlemi nasıl yapılır?', kw: 'diş eti küretaj', cat: 'periodontoloji', p: 43 },
  { topic_tr: 'Diş taşı oluşumunu yavaşlatan günlük beslenme ve bakım alışkanlıkları', kw: 'diş taşı önleme', cat: 'bakim', p: 43 },
  { topic_tr: 'İmplant öncesi CBCT 3D kemik ölçümü neden planlama kalitesini artırır?', kw: 'implant 3d planlama', cat: 'dijital', p: 42 },
  { topic_tr: 'Tek diş eksikliğinde geçici Maryland köprü ne zaman tercih edilir?', kw: 'maryland köprü geçici', cat: 'kaplama', p: 42 },
  { topic_tr: 'Sporcular için kişiye özel ağız koruyucu (mouthguard) neden önemlidir?', kw: 'diş koruyucu sporcu', cat: 'bakim', p: 41 },
  { topic_tr: 'Almanya ve Avrupa’dan Türkiye’ye diş tedavisi planlarken sigorta belgeleri', kw: 'avrupa türkiye diş tedavisi belge', cat: 'saglik-turizmi', p: 41 },
  { topic_tr: 'Diş eti büyümesinin ilaçlarla ilişkisi ve tedavi yaklaşımı', kw: 'diş eti büyümesi nedenleri', cat: 'periodontoloji', p: 40 },
  { topic_tr: 'Ağız kuruluğunda florürlü bakım ve tükürük destekleyici alışkanlıklar', kw: 'ağız kuruluğu diş bakımı', cat: 'bakim', p: 40 },
  { topic_tr: 'İnley ve onley porselen dolguların kompozit dolgudan farkları', kw: 'inley onley dolgu farkı', cat: 'kaplama', p: 39 },
  { topic_tr: 'Klasik diş fırçalama hataları: Sert fırçalama ve diş eti hasarı', kw: 'sert diş fırçalama zararları', cat: 'bakim', p: 39 },
  { topic_tr: 'Diş hekimi korkusu (dental anksiyete) olan hastalar için ilk randevu rehberi', kw: 'diş hekimi korkusu yönetimi', cat: 'bakim', p: 38 },
  { topic_tr: 'Çocuklarda gece diş gıcırdatma neden olur, ne zaman kontrol gerekir?', kw: 'çocuklarda diş gıcırdatma', cat: 'pedodonti', p: 38 },
];

async function downloadFile(url, destPath, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 SaatciMigrationBot/1.0' },
        signal: AbortSignal.timeout(20000),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.length === 0) throw new Error('Empty response');
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buf);
      return buf.length;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const current = items[idx++];
      await fn(current);
    }
  });
  await Promise.all(workers);
}

async function main() {
  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`Excel file not found: ${EXCEL_PATH}`);
  }
  console.log(`[import] Reading Excel: ${EXCEL_PATH}`);
  const wb = XLSX.readFile(EXCEL_PATH);
  const urlMapRows = XLSX.utils.sheet_to_json(wb.Sheets['Tum_URL_ve_SEO_Haritasi'], { defval: '' });
  const blogRows = XLSX.utils.sheet_to_json(wb.Sheets['Blog_Yazilari_4_Dil'], { defval: '' });
  const pageRows = XLSX.utils.sheet_to_json(wb.Sheets['Sayfa_ve_Tedavi_Icerikleri'], { defval: '' });
  const mediaRows = XLSX.utils.sheet_to_json(wb.Sheets['Gorsel_Envanteri'], { defval: '' });

  console.log(`[import] Rows -> URLMap: ${urlMapRows.length}, Blogs: ${blogRows.length}, Pages: ${pageRows.length}, Media: ${mediaRows.length}`);

  const db = new Database(DB_PATH);
  initDb(db);

  // 1. Seed primary site (idempotent)
  const defaultIndexNow = process.env.INDEXNOW_KEY || crypto.randomBytes(16).toString('hex');
  const defaultSeoSettings = {
    indexnowKey: defaultIndexNow,
    googleIndexingSaJson: process.env.GOOGLE_INDEXING_SA_JSON || '',
    websubEnabled: true,
    aiProvider: process.env.AI_PROVIDER || 'gemini',
    aiApiKey: process.env.AI_API_KEY || '',
    aiModel: process.env.AI_MODEL || 'gemini-3.5-flash-lite',
    aiBaseUrl: process.env.AI_BASE_URL || '',
    dailyPublishEnabled: true,
    publishHour: 9,
    publishTimezone: 'Europe/Istanbul',
    autoPublish: true,
    webhookUrl: '',
    llmsIntro:
      'Özel Mustafa Saatçi Ağız ve Diş Sağlığı Polikliniği (Saatçi Dental Clinic) is a multidisciplinary dental clinic and oral & maxillofacial surgery center in Maltepe, Istanbul, Türkiye, with an in-house digital dental laboratory and International Health Tourism Authorization Certificate ST-6075.',
  };

  db.prepare(`
    INSERT OR IGNORE INTO sites (
      slug, name, legal_name, primary_domain, is_default, default_locale, enabled_locales,
      brand_primary, brand_accent, logo_path, phone_primary, phone_secondary, whatsapp_number,
      email, address, city, district, geo_lat, geo_lng, working_hours,
      certificate_no, tax_office, tax_no, instagram_url, maps_url, seo_settings_json
    ) VALUES (?, ?, ?, ?, 1, 'tr', ?, '#1B3A4B', '#0D9488', '/images/brand/logo-v2.png', ?, ?, ?, ?, ?, 'İstanbul', 'Maltepe', 40.9247, 29.1310, ?, 'ST-6075', 'KÜÇÜKYALI', '7352207784', ?, ?, ?)
  `).run(
    'saatci-dental',
    'Saatçi Dental Clinic',
    'SAATÇİ GRUP SAĞLIK HİZMETLERİ LİMİTED ŞİRKETİ',
    'www.mustafasaatciadsp.com',
    JSON.stringify(['tr', 'en', 'de', 'ar']),
    '+90 538 701 73 77',
    '+90 216 771 72 10',
    '905387017377',
    'info@mustafasaatciadsp.com',
    'Bağlarbaşı Mahallesi Feyzullah Caddesi No: 10/A, 34844 Maltepe, İstanbul',
    'Pazartesi–Cumartesi 09:30 – 19:30 (Pazar kapalı)',
    'https://www.instagram.com/mustafasaatciadsp/',
    'https://maps.google.com/?q=Ba%C4%9Flarba%C5%9F%C4%B1+Mahallesi+Feyzullah+Caddesi+No+10/A+Maltepe+Istanbul',
    JSON.stringify(defaultSeoSettings)
  );

  const site = db.prepare('SELECT * FROM sites WHERE slug = ?').get('saatci-dental');
  db.prepare('INSERT OR IGNORE INTO site_domains (site_id, hostname, redirect_to_primary) VALUES (?, ?, 1)').run(
    site.id,
    'mustafasaatciadsp.com'
  );

  // Build URL map lookup by full URL and decoded path
  const sitemapFlagByUrl = new Map();
  const urlMetaByUrl = new Map();
  for (const r of urlMapRows) {
    const u = String(r.URL || '').trim();
    const inSm = String(r.Sitemapte_Var || '').toLowerCase() === 'evet' ? 1 : 0;
    sitemapFlagByUrl.set(u, inSm);
    urlMetaByUrl.set(u, r);
  }

  // 2. Import 100 Pages
  const upsertPage = db.prepare(`
    INSERT INTO pages (
      site_id, locale, page_type, translation_group, path, slug, seo_title, meta_description, h1,
      in_sitemap, cover_image, images_json, word_count, markdown_content, html_content, plain_text, faq_json, seo_score, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(site_id, path) DO UPDATE SET
      seo_title=excluded.seo_title,
      meta_description=excluded.meta_description,
      h1=excluded.h1,
      in_sitemap=excluded.in_sitemap,
      cover_image=excluded.cover_image,
      images_json=excluded.images_json,
      word_count=excluded.word_count,
      markdown_content=excluded.markdown_content,
      html_content=excluded.html_content,
      plain_text=excluded.plain_text,
      faq_json=excluded.faq_json,
      seo_score=excluded.seo_score
  `);

  const txPages = db.transaction(() => {
    for (const r of pageRows) {
      const locale = String(r.Dil || 'TR').toLowerCase();
      const pageType = String(r.Tur || '').trim();
      const fullUrl = String(r.URL || '').trim();
      const decodedPath = safeDecode(String(r.Path || '').trim()) || `/${locale}`;
      const prefix = `/${locale}`;
      const translationGroup = decodedPath.startsWith(prefix) ? decodedPath.slice(prefix.length) || '/' : decodedPath;
      const parts = decodedPath.split('/').filter(Boolean);
      const slug = parts.length > 1 ? parts[parts.length - 1] : '';

      const rawImages = String(r.Gorseller || '')
        .split('|')
        .map((x) => mapPackageImagePath(x.trim()))
        .filter(Boolean);
      const coverImage = rawImages[0] || '';

      const mdRaw = cleanEmailArtifact(r.Icerik_Markdown || '', site.email);
      const plainRaw = cleanEmailArtifact(r.Icerik_Duz_Metin || '', site.email);
      const htmlContent = String(marked.parse(mdRaw));
      const wordCount = Number(r.Kelime_Sayisi) || countWords(htmlContent);
      const faqs = extractFaqs(htmlContent);
      const seoTitle = cleanEmailArtifact(r.SEO_Title || '', site.email).trim();
      const metaDesc = cleanEmailArtifact(r.Meta_Description || '', site.email).trim();
      const h1 = cleanEmailArtifact(r.H1 || '', site.email).trim();
      const inSitemap = sitemapFlagByUrl.has(fullUrl) ? sitemapFlagByUrl.get(fullUrl) : pageType === 'kurumsal_yasal' ? 0 : 1;
      const seoScore = calcScore({
        seoTitle,
        metaDescription: metaDesc,
        h1,
        htmlContent,
        wordCount,
        coverImage,
        coverAlt: h1,
        faqs,
      });

      upsertPage.run(
        site.id,
        locale,
        pageType,
        translationGroup,
        decodedPath,
        slug,
        seoTitle,
        metaDesc,
        h1,
        inSitemap,
        coverImage,
        JSON.stringify(rawImages),
        wordCount,
        mdRaw,
        htmlContent,
        plainRaw,
        JSON.stringify(faqs),
        seoScore
      );
    }
  });
  txPages();
  console.log(`[import] Imported ${pageRows.length} pages.`);

  // 3. Import 624 Blog Posts
  const upsertBlog = db.prepare(`
    INSERT INTO blog_posts (
      site_id, translation_group, locale, slug, path, status, published_at, updated_at,
      h1, seo_title, meta_description, geo_summary, cover_image, cover_alt,
      word_count, html_content, plain_text, faq_json, sources_json, seo_score, in_sitemap, is_ai_generated
    ) VALUES (?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, '[]', ?, ?, 0)
    ON CONFLICT(site_id, locale, slug) DO UPDATE SET
      translation_group=excluded.translation_group,
      path=excluded.path,
      published_at=excluded.published_at,
      updated_at=excluded.updated_at,
      h1=excluded.h1,
      seo_title=excluded.seo_title,
      meta_description=excluded.meta_description,
      cover_image=excluded.cover_image,
      cover_alt=excluded.cover_alt,
      word_count=excluded.word_count,
      html_content=excluded.html_content,
      plain_text=excluded.plain_text,
      faq_json=excluded.faq_json,
      seo_score=excluded.seo_score,
      in_sitemap=excluded.in_sitemap
  `);

  const txBlogs = db.transaction(() => {
    for (const r of blogRows) {
      const locale = String(r.Dil || 'TR').toLowerCase();
      const fullUrl = String(r.URL || '').trim();
      const slug = safeDecode(String(r.Slug || '').trim());
      const relPath = `/${locale}/blog/${slug}`;

      // Derive stable translation group from TR hreflang slug
      const hreflangTr = String(r.Hreflang_TR || '').trim();
      let group = slug;
      if (hreflangTr) {
        const idx = hreflangTr.indexOf('/blog/');
        if (idx > -1) group = safeDecode(hreflangTr.slice(idx + 6).replace(/\/+$/, ''));
      }

      const publishedAt = String(r.Yayin_Tarihi || '').trim();
      const updatedAt = String(r.Guncelleme_Tarihi || publishedAt).trim();
      const h1 = String(r.Baslik_H1 || '').trim();
      const seoTitle = String(r.SEO_Title || h1).trim();
      const metaDesc = String(r.Meta_Description || '').trim();
      const coverImage = mapPackageImagePath(r.Paket_Gorsel_Yolu || '');
      const coverAlt = String(r.Kapak_Alt_Metni || h1).trim();
      const htmlContent = cleanEmailArtifact(r.Icerik_Temiz_HTML || '', site.email);
      const plainText = cleanEmailArtifact(r.Icerik_Duz_Metin || '', site.email);
      const wordCount = Number(r.Kelime_Sayisi) || countWords(htmlContent);
      const faqs = extractFaqs(htmlContent);
      const inSitemap = sitemapFlagByUrl.has(fullUrl) ? sitemapFlagByUrl.get(fullUrl) : 1;
      const seoScore = calcScore({
        seoTitle,
        metaDescription: metaDesc,
        h1,
        htmlContent,
        wordCount,
        coverImage,
        coverAlt,
        faqs,
      });

      upsertBlog.run(
        site.id,
        group,
        locale,
        slug,
        relPath,
        publishedAt,
        updatedAt,
        h1,
        seoTitle,
        metaDesc,
        coverImage,
        coverAlt,
        wordCount,
        htmlContent,
        plainText,
        JSON.stringify(faqs),
        seoScore,
        inSitemap
      );
    }
  });
  txBlogs();
  console.log(`[import] Imported ${blogRows.length} blog posts.`);

  // 4. Mirror all 186 media files locally
  const upsertMedia = db.prepare(`
    INSERT INTO media_assets (site_id, category, local_path, public_url, original_url, size_kb, alt_text)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(site_id, public_url) DO UPDATE SET
      local_path=excluded.local_path,
      size_kb=excluded.size_kb
  `);

  let okCount = 0;
  let cachedCount = 0;
  const failed = [];
  const skipDownload = process.env.SKIP_MEDIA_DOWNLOAD === '1';

  await runPool(mediaRows, 8, async (r) => {
    const pkgPath = String(r.Paket_Dosya_Yolu || '').trim().replace(/^\/+/, '');
    const origUrl = String(r.Orijinal_URL || '').trim();
    if (!pkgPath) return;

    const relMedia = pkgPath.startsWith('gorseller/') ? pkgPath.slice('gorseller/'.length) : pkgPath;
    const destPath = path.join(MEDIA_DIR, relMedia);
    const publicUrl = mapPackageImagePath(pkgPath);
    let sizeKb = Number(r.Boyut_KB) || 0;

    // Check if user already placed gorseller/ folder in workspace
    const localSource = path.join(ROOT, pkgPath);
    if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
      sizeKb = Math.round((fs.statSync(destPath).size / 1024) * 10) / 10;
      cachedCount++;
      okCount++;
    } else if (fs.existsSync(localSource) && fs.statSync(localSource).size > 0) {
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.copyFileSync(localSource, destPath);
      sizeKb = Math.round((fs.statSync(destPath).size / 1024) * 10) / 10;
      okCount++;
    } else if (!skipDownload && origUrl) {
      try {
        const bytes = await downloadFile(origUrl, destPath);
        sizeKb = Math.round((bytes / 1024) * 10) / 10;
        okCount++;
      } catch (err) {
        failed.push({ pkgPath, origUrl, err: err.message });
      }
    }

    upsertMedia.run(
      site.id,
      String(r.Kategori || ''),
      relMedia.replace(/\\/g, '/'),
      publicUrl,
      origUrl,
      sizeKb,
      String(r.Ornek_Alt_Metni || '').slice(0, 300)
    );
  });

  console.log(`[import] Media mirrored: ${okCount}/${mediaRows.length} (already cached: ${cachedCount}, failed: ${failed.length})`);
  if (failed.length > 0) {
    console.warn('[import] Failed media downloads (first 10):', failed.slice(0, 10));
  }

  // 5. Seed daily SEO/GEO topics (only if table is empty for this site)
  const existingTopicCount = db.prepare('SELECT COUNT(*) as c FROM content_topics WHERE site_id = ?').get(site.id).c;
  if (existingTopicCount === 0) {
    const insTopic = db.prepare(
      `INSERT INTO content_topics (site_id, topic_tr, primary_keyword, category, priority, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`
    );
    const txTopics = db.transaction(() => {
      for (const t of SEED_TOPICS) {
        insTopic.run(site.id, t.topic_tr, t.kw, t.cat, t.p);
      }
    });
    txTopics();
    console.log(`[import] Seeded ${SEED_TOPICS.length} SEO/GEO topics.`);
  } else {
    console.log(`[import] Topics already seeded (${existingTopicCount}).`);
  }

  // 6. Seed default admin user
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'SaatciAdmin2026!';
  const hasAdmin = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(adminUser);
  if (!hasAdmin) {
    db.prepare('INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, ?)').run(
      adminUser,
      hashPassword(adminPass),
      'admin'
    );
    console.log(`[import] Created admin user: ${adminUser}`);
  }

  // Summary check
  const pCount = db.prepare('SELECT COUNT(*) as c FROM pages WHERE site_id = ?').get(site.id).c;
  const bCount = db.prepare('SELECT COUNT(*) as c FROM blog_posts WHERE site_id = ?').get(site.id).c;
  const gCount = db.prepare('SELECT COUNT(DISTINCT translation_group) as c FROM blog_posts WHERE site_id = ?').get(site.id).c;
  const badEmailPages = db.prepare("SELECT COUNT(*) as c FROM pages WHERE html_content LIKE '%email protected%' OR plain_text LIKE '%email protected%'").get().c;
  const badEmailBlogs = db.prepare("SELECT COUNT(*) as c FROM blog_posts WHERE html_content LIKE '%email protected%' OR plain_text LIKE '%email protected%'").get().c;
  console.log(`[import] DONE -> DB: ${DB_PATH}`);
  console.log(`[import] Summary -> pages=${pCount}, blogs=${bCount} (${gCount} translation groups), email_protected_remaining=${badEmailPages + badEmailBlogs}`);
  db.close();
}

main().catch((err) => {
  console.error('[import] FATAL:', err);
  process.exit(1);
});
