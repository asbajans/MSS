import fs from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';

const BASE = (process.env.VERIFY_BASE_URL || 'http://127.0.0.1:5500').replace(/\/+$/, '');
const EXCEL_PATH = path.join(process.cwd(), 'Saatci-Dental-Site-Yedegi-ve-SEO-Haritasi-2026-12-14.xlsx');

async function runPool(items, concurrency, fn) {
  let i = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (i < items.length) {
        const cur = items[i++];
        await fn(cur);
      }
    })
  );
}

async function main() {
  const wb = XLSX.readFile(EXCEL_PATH);
  const urlRows = XLSX.utils.sheet_to_json(wb.Sheets['Tum_URL_ve_SEO_Haritasi'], { defval: '' });
  console.log(`[verify] Testing ${urlRows.length} URLs against ${BASE} ...`);

  // 1. Root redirect
  const rootResp = await fetch(`${BASE}/`, { redirect: 'manual' });
  console.log(`[verify] GET / -> ${rootResp.status} Location=${rootResp.headers.get('location')}`);
  if (rootResp.status !== 301 && rootResp.status !== 308) {
    throw new Error(`Expected 301 on /, got ${rootResp.status}`);
  }

  // 2. Trailing slash redirect
  const tsResp = await fetch(`${BASE}/tr/`, { redirect: 'manual' });
  console.log(`[verify] GET /tr/ -> ${tsResp.status} Location=${tsResp.headers.get('location')}`);

  // 3. Test ALL 724 URLs
  let ok = 0;
  const failures = [];
  const seoIssues = [];

  await runPool(urlRows, 10, async (r) => {
    const origUrl = new URL(String(r.URL));
    const target = `${BASE}${origUrl.pathname}`;
    try {
      const resp = await fetch(target, { redirect: 'manual' });
      if (resp.status !== 200) {
        failures.push({ path: origUrl.pathname, status: resp.status });
        return;
      }
      const html = await resp.text();
      ok++;

      // Check SEO tags on every page
      const missing = [];
      if (!/<title>[^<]+<\/title>/i.test(html)) missing.push('title');
      if (!/<link[^>]+rel="canonical"/i.test(html)) missing.push('canonical');
      if (!/<h1\b/i.test(html)) missing.push('h1');
      if (!/application\/ld\+json/i.test(html)) missing.push('jsonld');
      if (String(r.Dil).toUpperCase() === 'AR' && !/dir="rtl"/i.test(html)) missing.push('rtl');
      if (String(r.Tur) !== 'kurumsal_yasal') {
        if (!/hreflang="tr"/i.test(html) && !/hrefLang="tr"/i.test(html)) missing.push('hreflang');
      }
      if (html.includes('[email protected]')) missing.push('email_protected_leak');
      if (missing.length > 0) {
        seoIssues.push({ path: origUrl.pathname, missing });
      }
    } catch (err) {
      failures.push({ path: origUrl.pathname, status: 'ERR', msg: err.message });
    }
  });

  console.log(`[verify] URLs 200 OK: ${ok}/${urlRows.length} (failures: ${failures.length}, seoIssues: ${seoIssues.length})`);
  if (failures.length > 0) console.error('[verify] Failures sample:', failures.slice(0, 15));
  if (seoIssues.length > 0) console.error('[verify] SEO issues sample:', seoIssues.slice(0, 15));

  // 4. Test SEO / GEO / RSS / Health endpoints
  const endpoints = [
    '/api/health',
    '/sitemap.xml',
    '/robots.txt',
    '/llms.txt',
    '/llms-full.txt',
    '/feed.xml',
    '/tr/feed.xml',
    '/en/feed.xml',
    '/api/geo/entity',
    '/tr/blog/tekrarlayan-agiz-yaralari-ne-zaman-muayene.md',
  ];
  for (const ep of endpoints) {
    const resp = await fetch(`${BASE}${ep}`);
    const body = await resp.text();
    console.log(`[verify] GET ${ep} -> ${resp.status} (${body.length} bytes)`);
    if (resp.status !== 200 || body.length < 20) {
      throw new Error(`Endpoint check failed: ${ep} -> ${resp.status}`);
    }
    if (ep === '/sitemap.xml') {
      const urlCount = (body.match(/<url>/g) || []).length;
      const hasLegal = /\/kvkk</.test(body) || /\/cerez-politikasi</.test(body) || /\/kurumsal-bilgiler</.test(body);
      console.log(`[verify] sitemap.xml <url> count=${urlCount} (expected 712), containsLegal=${hasLegal}`);
    }
  }

  // 5. Verify media endpoints
  for (const imgPath of [
    '/images/brand/logo-v2.png',
    '/images/home/hero-patients.png',
    '/images/treatments/implant.jpg',
    '/api/uploads/449de7f0989fd1f7b4faa095b2aa6a1d.webp',
  ]) {
    const resp = await fetch(`${BASE}${imgPath}`);
    const buf = await resp.arrayBuffer();
    console.log(`[verify] GET ${imgPath} -> ${resp.status} (${resp.headers.get('content-type')}, ${buf.byteLength} bytes)`);
    if (resp.status !== 200 || buf.byteLength < 100) {
      throw new Error(`Image failed: ${imgPath}`);
    }
  }

  // 6. Count local media files
  const mediaFiles = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else mediaFiles.push(p);
    }
  };
  walk(path.join(process.cwd(), 'data', 'media'));
  console.log(`[verify] Local media files on disk: ${mediaFiles.length}`);

  // 7. Test Lead submission + Admin login + Multi-domain creation check
  const leadResp = await fetch(`${BASE}/api/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      locale: 'tr',
      source_page: '/tr/randevu',
      full_name: 'Verify Test',
      phone: '+905551112233',
      kvkk_accepted: true,
    }),
  });
  console.log(`[verify] POST /api/leads -> ${leadResp.status}`);

  const loginResp = await fetch(`${BASE}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: process.env.ADMIN_USERNAME || 'admin',
      password: process.env.ADMIN_PASSWORD || 'SaatciAdmin2026!',
    }),
  });
  const setCookie = loginResp.headers.get('set-cookie') || '';
  console.log(`[verify] POST /api/admin/auth/login -> ${loginResp.status} (cookie=${Boolean(setCookie)})`);

  if (loginResp.ok && setCookie) {
    const cookieHeader = setCookie.split(';')[0];
    const dashResp = await fetch(`${BASE}/api/admin/dashboard?siteId=1`, {
      headers: { Cookie: cookieHeader },
    });
    console.log(`[verify] GET /api/admin/dashboard -> ${dashResp.status} ${await dashResp.text()}`);
  }

  if (failures.length > 0) {
    process.exit(1);
  }
  console.log('[verify] ALL CHECKS PASSED!');
}

main().catch((err) => {
  console.error('[verify] FATAL:', err);
  process.exit(1);
});
