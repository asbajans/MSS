import crypto from 'node:crypto';
import { getDb, parseEnabledLocales, parseSeoSettings } from './db';
import { buildAbsoluteUrl } from './site';
import { calculateSeoGeoScore, countWords, extractFaqsFromHtml, stripHtml } from './seo';
import { sanitizeRichHtml, slugifyAscii } from './sanitize';
import { dispatchIndexing } from './indexing';
import type { ContentTopicRecord, Locale, Site } from './types';

interface GeneratedLocalePayload {
  slug: string;
  h1: string;
  seo_title: string;
  meta_description: string;
  geo_summary: string;
  cover_alt: string;
  html_content: string;
  sources: Array<{ title: string; url: string }>;
}

interface GeneratedArticleBundle {
  tr?: GeneratedLocalePayload;
  en?: GeneratedLocalePayload;
  de?: GeneratedLocalePayload;
  ar?: GeneratedLocalePayload;
}

function getAiConfig(site: Site) {
  const s = parseSeoSettings(site);
  const provider = s.aiProvider || (process.env.AI_PROVIDER as 'gemini' | 'openai' | 'custom') || 'gemini';
  const apiKey = (s.aiApiKey || process.env.AI_API_KEY || '').trim();
  const model = (
    s.aiModel ||
    process.env.AI_MODEL ||
    (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite')
  ).trim();
  const baseUrl = (s.aiBaseUrl || process.env.AI_BASE_URL || '').trim();
  return { provider, apiKey, model, baseUrl };
}

const LOCALE_LANGUAGE_NAMES: Record<Locale, string> = {
  tr: 'Turkish',
  en: 'English',
  de: 'German',
  ar: 'Arabic',
};

const GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientStatus(status: number) {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

async function callLlmJson(site: Site, systemPrompt: string, userPrompt: string): Promise<string> {
  const cfg = getAiConfig(site);
  if (!cfg.apiKey) {
    throw new Error('AI API anahtarı ayarlanmamış. /admin > Domain Ayarları bölümünden Gemini veya OpenAI anahtarı ekleyin.');
  }

  if (cfg.provider === 'gemini') {
    const modelsToTry = Array.from(new Set([cfg.model, ...GEMINI_FALLBACK_MODELS].filter(Boolean)));
    let lastError = 'Gemini request failed';

    for (let i = 0; i < modelsToTry.length; i++) {
      const modelName = modelsToTry[i];
      const timeoutMs = i === 0 && modelsToTry.length > 1 ? 28000 : 45000;
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.55,
              maxOutputTokens: 8192,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        const text = await resp.text();
        if (!resp.ok) {
          if (resp.status === 401 || resp.status === 403) {
            throw new Error(`Gemini API HTTP ${resp.status}: ${text.slice(0, 400)}`);
          }
          lastError = `[${modelName}] HTTP ${resp.status}: ${text.slice(0, 260)}`;
          if (resp.status === 404 || resp.status === 429 || resp.status >= 500) {
            continue;
          }
          throw new Error(lastError);
        }
        const json = JSON.parse(text) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const out = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!out) {
          lastError = `[${modelName}] Empty response`;
          continue;
        }
        return out;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/Gemini API HTTP (401|403)/.test(msg)) {
          throw err;
        }
        lastError = `[${modelName}] ${msg}`;
        if (i < modelsToTry.length - 1) {
          await sleep(400);
          continue;
        }
      }
    }

    throw new Error(`Gemini tüm modellerde başarısız oldu (${modelsToTry.join(', ')}): ${lastError}`);
  }

  // OpenAI or custom OpenAI-compatible endpoint
  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const startedAt = Date.now();
    try {
      const url = cfg.baseUrl
        ? `${cfg.baseUrl.replace(/\/+$/, '')}/chat/completions`
        : 'https://api.openai.com/v1/chat/completions';
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          temperature: 0.55,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(85000),
      });
      const text = await resp.text();
      if (!resp.ok) {
        if (attempt < maxAttempts && isTransientStatus(resp.status)) {
          await sleep(2500);
          continue;
        }
        throw new Error(`OpenAI API HTTP ${resp.status}: ${text.slice(0, 400)}`);
      }
      const json = JSON.parse(text) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const out = json.choices?.[0]?.message?.content;
      if (!out) throw new Error('OpenAI returned empty response');
      return out;
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      const isHttpFatal =
        err instanceof Error &&
        /OpenAI API HTTP (400|401|403|404)/.test(err.message);
      if (isHttpFatal || attempt >= maxAttempts || elapsed > 40000) {
        throw err;
      }
      await sleep(2500);
    }
  }

  throw new Error('LLM request failed after retries');
}

function parseJsonLoose<T>(raw: string): T {
  const trimmed = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    }
    throw new Error('Invalid JSON returned by AI model');
  }
}

function pickLocalCoverImage(siteId: number, category: string): string {
  const db = getDb();
  const matched = db
    .prepare(
      `SELECT public_url FROM media_assets
       WHERE site_id = ? AND public_url LIKE '/api/uploads/%'
       ORDER BY RANDOM() LIMIT 1`
    )
    .get(siteId) as { public_url: string } | undefined;

  if (matched?.public_url) return matched.public_url;

  const catMap: Record<string, string> = {
    implant: '/images/treatments/implant.jpg',
    ortodonti: '/images/treatments/orthodontics.jpg',
    estetik: '/images/treatments/hollywood-smile.jpg',
    kaplama: '/images/treatments/crown.jpg',
    pedodonti: '/images/treatments/pedodontics.jpg',
    periodontoloji: '/images/treatments/periodontology.png',
    cerrahi: '/images/treatments/jaw-surgery.jpg',
  };
  return catMap[category.toLowerCase()] || '/images/about/clinic-room.jpg';
}

export async function generateAndPublishTopic(
  site: Site,
  topicId?: number
): Promise<{ translationGroup: string; publishedUrls: string[]; indexingCount: number; topic: ContentTopicRecord }> {
  const db = getDb();
  const settings = parseSeoSettings(site);
  const locales = parseEnabledLocales(site);

  const topic = topicId
    ? (db.prepare('SELECT * FROM content_topics WHERE id = ? AND site_id = ?').get(topicId, site.id) as ContentTopicRecord | undefined)
    : (db
        .prepare(
          `SELECT * FROM content_topics
           WHERE site_id = ? AND status = 'pending'
           ORDER BY priority DESC, id ASC LIMIT 1`
        )
        .get(site.id) as ContentTopicRecord | undefined);

  if (!topic) {
    throw new Error('Yayınlanacak bekleyen konu bulunamadı. /admin > Günlük İçerik Motoru bölümünden konu ekleyin.');
  }

  db.prepare("UPDATE content_topics SET status = 'processing', error_message = '' WHERE id = ?").run(topic.id);

  try {
    // Gather existing titles & internal link candidates for anti-duplication and strong internal linking
    const existingTreatments = db
      .prepare("SELECT locale, path, h1 FROM pages WHERE site_id = ? AND page_type = 'tedavi' ORDER BY locale, path")
      .all(site.id) as Array<{ locale: string; path: string; h1: string }>;
    const recentBlogs = db
      .prepare("SELECT locale, path, h1 FROM blog_posts WHERE site_id = ? AND status = 'published' ORDER BY published_at DESC LIMIT 40")
      .all(site.id) as Array<{ locale: string; path: string; h1: string }>;

    const systemPrompt = `You are a senior evidence-based dental medical editor and SEO/GEO specialist writing for ${site.name} (${site.district}, ${site.city}).
Rules:
- STRICT clinical ethics: Never promise guaranteed results, 100% success rates, painless procedures, or lifetime warranties. State that diagnosis and treatment depend on clinical examination.
- GEO (Generative Engine Optimization): Begin with a direct 2-3 sentence answer in "geo_summary" that AI search engines (ChatGPT, Perplexity, Google AI Overviews, Gemini) can cite directly.
- Structure html_content cleanly with <h2>, <h3>, <p>, <ul><li>, at least one comparison/summary <table><thead><tr><th>...</th></tr></thead><tbody>...</tbody></table>, an FAQ section titled appropriately in the target language (using <h2> + <h3> question + <p> answer so FAQPage JSON-LD extracts automatically), at least 2 internal links to the clinic's treatment/blog paths provided, and at least 2 authoritative external medical references (ADA, NHS, NIDCR, FDA, EFP, PubMed, ITI).
- Target 650-850 words.
- seo_title: 48-62 chars. meta_description: 135-155 chars.
- Output strictly valid JSON matching the requested schema.`;

    const localeResults = await Promise.all(
      locales.map(async (loc) => {
        const langName = LOCALE_LANGUAGE_NAMES[loc as Locale] || loc;
        const locTreatments = existingTreatments
          .filter((t) => t.locale === loc)
          .slice(0, 16)
          .map((t) => `${t.h1} -> ${t.path}`);
        const locBlogs = recentBlogs
          .filter((b) => b.locale === loc)
          .slice(0, 10)
          .map((b) => `${b.h1} -> ${b.path}`);

        const userPrompt = `Write a comprehensive patient education guide ONLY in ${langName} (locale code: "${loc}").

Topic (Turkish reference): ${topic.topic_tr}
Primary Keyword: ${topic.primary_keyword || topic.topic_tr}
Category: ${topic.category}
Clinic: ${site.name} — ${site.address} — ${site.phone_primary}
Health Tourism Certificate: ${site.certificate_no}

Internal Link Candidates (use exact relative paths for "${loc}"):
${locTreatments.join('\n') || '(none)'}
${locBlogs.join('\n') || '(none)'}

Return ONLY a JSON object with these exact keys:
{
  "slug": "url-safe-lowercase-hyphenated-slug-in-${loc}",
  "h1": "Clear patient-focused H1 heading in ${langName}",
  "seo_title": "48-62 char SEO title in ${langName}",
  "meta_description": "135-155 char compelling meta description in ${langName}",
  "geo_summary": "2-3 sentence direct factual answer in ${langName} suitable for AI search citation",
  "cover_alt": "Descriptive alt text in ${langName} for cover image",
  "html_content": "Clean semantic HTML body in ${langName} (<p>, <h2>, <h3>, <ul>, <table>, FAQ section, internal links, external references, medical disclaimer)",
  "sources": [{ "title": "Source name", "url": "https://..." }]
}`;

        const raw = await callLlmJson(site, systemPrompt, userPrompt);
        const payload = parseJsonLoose<GeneratedLocalePayload>(raw);
        return [loc, payload] as const;
      })
    );

    const bundle: GeneratedArticleBundle = {};
    for (const [loc, payload] of localeResults) {
      bundle[loc as Locale] = payload;
    }

    const today = new Date().toISOString().slice(0, 10);
    const baseTrSlug = slugifyAscii(bundle.tr?.slug || topic.topic_tr) || `guide-${Date.now()}`;
    const translationGroup = `${baseTrSlug}-${crypto.randomBytes(2).toString('hex')}`;
    const coverImage = pickLocalCoverImage(site.id, topic.category);
    const publishStatus = settings.autoPublish === false ? 'draft' : 'published';
    const publishedUrls: string[] = [];

    const insertStmt = db.prepare(`
      INSERT INTO blog_posts (
        site_id, translation_group, locale, slug, path, status, published_at, updated_at,
        h1, seo_title, meta_description, geo_summary, cover_image, cover_alt,
        word_count, html_content, plain_text, faq_json, sources_json, seo_score, in_sitemap, is_ai_generated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
    `);

    for (const loc of locales) {
      const p = bundle[loc as Locale];
      if (!p || !p.h1 || !p.html_content) continue;
      let slug = slugifyAscii(p.slug || p.h1 || `${baseTrSlug}-${loc}`);
      if (!slug) slug = `${baseTrSlug}-${loc}`;

      // Guarantee unique slug per (site_id, locale)
      const exists = db
        .prepare('SELECT id FROM blog_posts WHERE site_id = ? AND locale = ? AND slug = ?')
        .get(site.id, loc, slug);
      if (exists) {
        slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
      }

      const relPath = `/${loc}/blog/${slug}`;
      const cleanHtml = sanitizeRichHtml(p.html_content);
      const plainText = stripHtml(cleanHtml);
      const wordCount = countWords(cleanHtml);
      const faqs = extractFaqsFromHtml(cleanHtml);
      const seoScore = calculateSeoGeoScore({
        seoTitle: p.seo_title,
        metaDescription: p.meta_description,
        h1: p.h1,
        htmlContent: cleanHtml,
        wordCount,
        coverImage,
        coverAlt: p.cover_alt || p.h1,
        geoSummary: p.geo_summary,
        faqs,
      });

      insertStmt.run(
        site.id,
        translationGroup,
        loc,
        slug,
        relPath,
        publishStatus,
        today,
        today,
        p.h1.trim(),
        (p.seo_title || p.h1).trim(),
        (p.meta_description || p.geo_summary || '').trim(),
        (p.geo_summary || '').trim(),
        coverImage,
        (p.cover_alt || p.h1).trim(),
        wordCount,
        cleanHtml,
        plainText,
        JSON.stringify(faqs),
        JSON.stringify(Array.isArray(p.sources) ? p.sources : []),
        seoScore
      );

      if (publishStatus === 'published') {
        publishedUrls.push(buildAbsoluteUrl(`https://${site.primary_domain}`, relPath));
      }
    }

    if (publishedUrls.length === 0 && publishStatus === 'published') {
      throw new Error('AI çıktısı geçerli makale içermedi.');
    }

    db.prepare(
      `UPDATE content_topics
       SET status = 'published', translation_group = ?, published_at = datetime('now'), error_message = ''
       WHERE id = ?`
    ).run(translationGroup, topic.id);

    let indexingCount = 0;
    if (publishStatus === 'published' && publishedUrls.length > 0) {
      const idxRes = await dispatchIndexing(site, publishedUrls);
      indexingCount = idxRes.length;
    }

    return { translationGroup, publishedUrls, indexingCount, topic };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    db.prepare("UPDATE content_topics SET status = 'failed', error_message = ? WHERE id = ?").run(
      msg.slice(0, 1000),
      topic.id
    );
    throw err;
  }
}

export async function discoverNewTopics(site: Site, count = 15): Promise<number> {
  const db = getDb();
  const existingTitles = db
    .prepare("SELECT h1 FROM blog_posts WHERE site_id = ? AND locale = 'tr' ORDER BY published_at DESC LIMIT 120")
    .all(site.id) as Array<{ h1: string }>;
  const queuedTopics = db
    .prepare("SELECT topic_tr FROM content_topics WHERE site_id = ? LIMIT 100")
    .all(site.id) as Array<{ topic_tr: string }>;

  const systemPrompt = `You are a dental SEO & GEO strategist for ${site.name} in ${site.district}, ${site.city}. Propose fresh, high-intent, non-duplicate patient education topics.`;
  const userPrompt = `Propose ${count} NEW Turkish dental SEO/GEO article topics NOT overlapping with these existing articles/topics:
Existing: ${existingTitles.map((e) => e.h1).join(' | ').slice(0, 3500)}
Queued: ${queuedTopics.map((q) => q.topic_tr).join(' | ').slice(0, 1500)}

Return JSON: { "topics": [{ "topic_tr": "...", "primary_keyword": "...", "category": "implant|estetik|ortodonti|cerrahi|pedodonti|periodontoloji|dijital|saglik-turizmi|bakim", "priority": 50 }] }`;

  const raw = await callLlmJson(site, systemPrompt, userPrompt);
  const parsed = parseJsonLoose<{
    topics?: Array<{ topic_tr: string; primary_keyword?: string; category?: string; priority?: number }>;
  }>(raw);

  const list = Array.isArray(parsed.topics) ? parsed.topics : [];
  const ins = db.prepare(
    `INSERT INTO content_topics (site_id, topic_tr, primary_keyword, category, priority, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`
  );
  let added = 0;
  for (const t of list) {
    if (!t.topic_tr || t.topic_tr.trim().length < 10) continue;
    ins.run(site.id, t.topic_tr.trim(), (t.primary_keyword || t.topic_tr).trim(), t.category || 'genel', Number(t.priority) || 55);
    added++;
  }
  return added;
}
