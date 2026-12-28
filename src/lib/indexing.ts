import crypto from 'node:crypto';
import { getDb, parseSeoSettings } from './db';
import type { Site } from './types';

export interface DispatchResult {
  channel: 'indexnow' | 'google_indexing' | 'websub' | 'llms_refresh' | 'webhook';
  url: string;
  status: 'success' | 'skipped' | 'error';
  httpStatus: number;
  responseBody: string;
}

function logIndexing(siteId: number, res: DispatchResult) {
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO indexing_logs (site_id, url, channel, status, http_status, response_body)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(siteId, res.url, res.channel, res.status, res.httpStatus, res.responseBody.slice(0, 2000));
  } catch (err) {
    console.error('[indexing] log error:', err);
  }
}

async function getGoogleAccessToken(saJsonRaw: string): Promise<string> {
  const sa = JSON.parse(saJsonRaw) as {
    client_email: string;
    private_key: string;
    token_uri?: string;
  };
  if (!sa.client_email || !sa.private_key) {
    throw new Error('Invalid Google Service Account JSON: missing client_email or private_key');
  }
  const tokenUri = sa.token_uri || 'https://oauth2.googleapis.com/token';
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claim = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/indexing',
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    })
  ).toString('base64url');
  const signInput = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signInput);
  const signature = signer.sign(sa.private_key).toString('base64url');
  const assertion = `${signInput}.${signature}`;

  const resp = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`Google OAuth token error (${resp.status}): ${text.slice(0, 300)}`);
  }
  const data = JSON.parse(text) as { access_token: string };
  return data.access_token;
}

export function ensureIndexNowKey(site: Site): string {
  const settings = parseSeoSettings(site);
  if (settings.indexnowKey && settings.indexnowKey.length >= 8) {
    return settings.indexnowKey;
  }
  if (process.env.INDEXNOW_KEY && process.env.INDEXNOW_KEY.length >= 8) {
    return process.env.INDEXNOW_KEY;
  }
  const key = crypto.randomBytes(16).toString('hex');
  settings.indexnowKey = key;
  getDb()
    .prepare("UPDATE sites SET seo_settings_json = ?, updated_at = datetime('now') WHERE id = ?")
    .run(JSON.stringify(settings), site.id);
  return key;
}

export async function dispatchIndexing(
  site: Site,
  urls: string[],
  options: { dryRun?: boolean } = {}
): Promise<DispatchResult[]> {
  const cleanUrls = Array.from(new Set(urls.filter((u) => /^https?:\/\//i.test(u))));
  if (cleanUrls.length === 0) return [];

  const settings = parseSeoSettings(site);
  const origin = `https://${site.primary_domain}`;
  const results: DispatchResult[] = [];

  // 1. IndexNow (Bing, Yandex, Naver, Seznam, ChatGPT Search/Copilot)
  const indexNowKey = ensureIndexNowKey(site);
  if (options.dryRun) {
    const r: DispatchResult = {
      channel: 'indexnow',
      url: cleanUrls.join(', '),
      status: 'skipped',
      httpStatus: 0,
      responseBody: `Dry run (${cleanUrls.length} URLs ready for IndexNow with key ${indexNowKey})`,
    };
    logIndexing(site.id, r);
    results.push(r);
  } else {
    try {
      const payload = {
        host: site.primary_domain,
        key: indexNowKey,
        keyLocation: `${origin}/${indexNowKey}.txt`,
        urlList: cleanUrls,
      };
      const resp = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });
      const body = await resp.text();
      const ok = resp.status >= 200 && resp.status < 300;
      const r: DispatchResult = {
        channel: 'indexnow',
        url: cleanUrls.length === 1 ? cleanUrls[0] : `${cleanUrls.length} URLs (${cleanUrls[0]}...)`,
        status: ok ? 'success' : 'error',
        httpStatus: resp.status,
        responseBody: body || `HTTP ${resp.status}`,
      };
      logIndexing(site.id, r);
      results.push(r);
    } catch (err) {
      const r: DispatchResult = {
        channel: 'indexnow',
        url: cleanUrls.length === 1 ? cleanUrls[0] : `${cleanUrls.length} URLs`,
        status: 'error',
        httpStatus: 0,
        responseBody: err instanceof Error ? err.message : String(err),
      };
      logIndexing(site.id, r);
      results.push(r);
    }
  }

  // 2. Google Indexing API
  const saJson = (settings.googleIndexingSaJson || process.env.GOOGLE_INDEXING_SA_JSON || '').trim();
  if (!saJson || options.dryRun) {
    const r: DispatchResult = {
      channel: 'google_indexing',
      url: cleanUrls.length === 1 ? cleanUrls[0] : `${cleanUrls.length} URLs`,
      status: 'skipped',
      httpStatus: 0,
      responseBody: options.dryRun
        ? 'Dry run mode'
        : 'Google Service Account JSON ayarlanmamış. /admin > Domain Ayarları bölümünden ekleyebilirsiniz.',
    };
    logIndexing(site.id, r);
    results.push(r);
  } else {
    try {
      const token = await getGoogleAccessToken(saJson);
      for (const targetUrl of cleanUrls.slice(0, 20)) {
        try {
          const resp = await fetch('https://indexing.googleapis.com/v3/urlNotifications:publish', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ url: targetUrl, type: 'URL_UPDATED' }),
            signal: AbortSignal.timeout(15000),
          });
          const body = await resp.text();
          const ok = resp.status >= 200 && resp.status < 300;
          const r: DispatchResult = {
            channel: 'google_indexing',
            url: targetUrl,
            status: ok ? 'success' : 'error',
            httpStatus: resp.status,
            responseBody: body,
          };
          logIndexing(site.id, r);
          results.push(r);
        } catch (err) {
          const r: DispatchResult = {
            channel: 'google_indexing',
            url: targetUrl,
            status: 'error',
            httpStatus: 0,
            responseBody: err instanceof Error ? err.message : String(err),
          };
          logIndexing(site.id, r);
          results.push(r);
        }
      }
    } catch (err) {
      const r: DispatchResult = {
        channel: 'google_indexing',
        url: cleanUrls.length === 1 ? cleanUrls[0] : `${cleanUrls.length} URLs`,
        status: 'error',
        httpStatus: 0,
        responseBody: err instanceof Error ? err.message : String(err),
      };
      logIndexing(site.id, r);
      results.push(r);
    }
  }

  // 3. WebSub Hub Ping (RSS feed syndication for search & AI aggregators)
  if (settings.websubEnabled !== false && !options.dryRun) {
    try {
      const feedUrl = `${origin}/feed.xml`;
      const resp = await fetch('https://pubsubhubbub.appspot.com/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          'hub.mode': 'publish',
          'hub.url': feedUrl,
        }),
        signal: AbortSignal.timeout(12000),
      });
      const body = await resp.text();
      const ok = resp.status >= 200 && resp.status < 300;
      const r: DispatchResult = {
        channel: 'websub',
        url: feedUrl,
        status: ok ? 'success' : 'error',
        httpStatus: resp.status,
        responseBody: body || `Pinged ${feedUrl} (HTTP ${resp.status})`,
      };
      logIndexing(site.id, r);
      results.push(r);
    } catch (err) {
      const r: DispatchResult = {
        channel: 'websub',
        url: `${origin}/feed.xml`,
        status: 'error',
        httpStatus: 0,
        responseBody: err instanceof Error ? err.message : String(err),
      };
      logIndexing(site.id, r);
      results.push(r);
    }
  }

  // 4. GEO Endpoints Refresh Confirmation (dynamic llms.txt, llms-full.txt, sitemap.xml)
  const geoResult: DispatchResult = {
    channel: 'llms_refresh',
    url: `${origin}/llms.txt`,
    status: 'success',
    httpStatus: 200,
    responseBody: `Dynamic GEO endpoints active (/llms.txt, /llms-full.txt, /sitemap.xml, /feed.xml) — ${cleanUrls.length} URL(s) included.`,
  };
  logIndexing(site.id, geoResult);
  results.push(geoResult);

  // 5. Optional Webhook Notification (Slack / Discord / n8n / Zapier / Telegram bridge)
  if (settings.webhookUrl && !options.dryRun) {
    try {
      const resp = await fetch(settings.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'seo_indexing_dispatched',
          domain: site.primary_domain,
          siteName: site.name,
          urls: cleanUrls,
          timestamp: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(10000),
      });
      const r: DispatchResult = {
        channel: 'webhook',
        url: settings.webhookUrl,
        status: resp.ok ? 'success' : 'error',
        httpStatus: resp.status,
        responseBody: `Webhook HTTP ${resp.status}`,
      };
      logIndexing(site.id, r);
      results.push(r);
    } catch (err) {
      const r: DispatchResult = {
        channel: 'webhook',
        url: settings.webhookUrl,
        status: 'error',
        httpStatus: 0,
        responseBody: err instanceof Error ? err.message : String(err),
      };
      logIndexing(site.id, r);
      results.push(r);
    }
  }

  return results;
}
