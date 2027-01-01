import { NextRequest, NextResponse } from 'next/server';
import { getDb, parseSeoSettings } from '@/lib/db';
import { generateAndPublishTopic, discoverNewTopics } from '@/lib/ai-generator';
import type { Site } from '@/lib/types';

export const dynamic = 'force-dynamic';

const activeSiteRuns = new Set<number>();

function getLocalHourAndDate(tz: string): { hour: number; dateStr: string } {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz || 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
    return {
      dateStr: `${get('year')}-${get('month')}-${get('day')}`,
      hour: Number(get('hour')) % 24,
    };
  } catch {
    const now = new Date();
    return { dateStr: now.toISOString().slice(0, 10), hour: now.getUTCHours() };
  }
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || '';
  const secret = process.env.CRON_SECRET || 'dev-cron-secret';
  if (authHeader !== `Bearer ${secret}` && process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const sites = db.prepare('SELECT * FROM sites ORDER BY id ASC').all() as Site[];
  const results: Array<{ domain: string; action: string; detail?: string }> = [];

  for (const site of sites) {
    const settings = parseSeoSettings(site);
    if (!settings.dailyPublishEnabled) {
      results.push({ domain: site.primary_domain, action: 'skipped', detail: 'dailyPublishEnabled=false' });
      continue;
    }
    if (!settings.aiApiKey && !process.env.AI_API_KEY) {
      results.push({ domain: site.primary_domain, action: 'skipped', detail: 'no_ai_api_key' });
      continue;
    }

    const tz = settings.publishTimezone || 'Europe/Istanbul';
    const targetHour = typeof settings.publishHour === 'number' ? settings.publishHour : 9;
    const { hour, dateStr } = getLocalHourAndDate(tz);

    if (hour < targetHour) {
      results.push({ domain: site.primary_domain, action: 'waiting', detail: `${hour}:00 < ${targetHour}:00 (${tz})` });
      continue;
    }

    if (activeSiteRuns.has(site.id)) {
      results.push({ domain: site.primary_domain, action: 'already_running' });
      continue;
    }

    // Clear stale running locks older than 5 minutes
    db.prepare(
      `UPDATE cron_runs
       SET status = 'error', summary = 'Timed out (stale lock cleared)', finished_at = datetime('now')
       WHERE site_id = ? AND job_type = 'daily_publish' AND status = 'running'
         AND finished_at IS NULL AND started_at <= datetime('now', '-5 minutes')`
    ).run(site.id);

    const currentlyRunning = db
      .prepare(
        `SELECT id FROM cron_runs
         WHERE site_id = ? AND job_type = 'daily_publish' AND status = 'running'
           AND finished_at IS NULL LIMIT 1`
      )
      .get(site.id);
    if (currentlyRunning) {
      results.push({ domain: site.primary_domain, action: 'already_running' });
      continue;
    }

    // Check if already succeeded today
    const alreadyRan = db
      .prepare(
        `SELECT id FROM cron_runs
         WHERE site_id = ? AND job_type = 'daily_publish' AND status = 'success'
           AND (summary LIKE ? OR started_at LIKE ?) LIMIT 1`
      )
      .get(site.id, `[${dateStr}]%`, `${dateStr}%`);
    if (alreadyRan) {
      results.push({ domain: site.primary_domain, action: 'already_published_today' });
      continue;
    }

    // Cooldown after recent error to prevent hammering Gemini every minute
    const recentError = db
      .prepare(
        `SELECT id FROM cron_runs
         WHERE site_id = ? AND job_type = 'daily_publish' AND status = 'error'
           AND finished_at > datetime('now', '-10 minutes')
         ORDER BY id DESC LIMIT 1`
      )
      .get(site.id);
    if (recentError) {
      results.push({ domain: site.primary_domain, action: 'cooldown_after_error' });
      continue;
    }

    activeSiteRuns.add(site.id);
    const runInfo = db
      .prepare("INSERT INTO cron_runs (site_id, job_type, status, summary) VALUES (?, 'daily_publish', 'running', ?)")
      .run(site.id, `[${dateStr}] Starting daily SEO/GEO publish`);
    const runId = Number(runInfo.lastInsertRowid);

    try {
      // Auto-replenish topics if running low
      const pendingCount = (
        db.prepare("SELECT COUNT(*) as c FROM content_topics WHERE site_id = ? AND status = 'pending'").get(site.id) as {
          c: number;
        }
      ).c;
      if (pendingCount < 5) {
        await discoverNewTopics(site, 15).catch(() => 0);
      }

      const out = await generateAndPublishTopic(site);
      const summary = `[${dateStr}] Published ${out.publishedUrls.length} localized URLs (${out.translationGroup}) & dispatched ${out.indexingCount} indexing events.`;
      db.prepare("UPDATE cron_runs SET status = 'success', summary = ?, finished_at = datetime('now') WHERE id = ?").run(
        summary,
        runId
      );
      results.push({ domain: site.primary_domain, action: 'published', detail: summary });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      db.prepare("UPDATE cron_runs SET status = 'error', summary = ?, finished_at = datetime('now') WHERE id = ?").run(
        `[${dateStr}] ${msg}`.slice(0, 500),
        runId
      );
      results.push({ domain: site.primary_domain, action: 'error', detail: msg });
    } finally {
      activeSiteRuns.delete(site.id);
    }
  }

  return NextResponse.json({ ok: true, results, checkedAt: new Date().toISOString() });
}
