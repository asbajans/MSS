import cron from 'node-cron';

const WEB_URL = (process.env.INTERNAL_WEB_URL || 'http://web:3000').replace(/\/+$/, '');
const CRON_SECRET = process.env.CRON_SECRET || 'dev-cron-secret';

console.log(`[scheduler] Started. Polling ${WEB_URL}/api/internal/cron/tick every minute.`);

let inFlight = false;

async function tick() {
  if (inFlight) return;
  inFlight = true;
  try {
    const resp = await fetch(`${WEB_URL}/api/internal/cron/tick`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${CRON_SECRET}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(150000),
    });
    const text = await resp.text();
    if (!resp.ok) {
      console.error(`[scheduler] Tick HTTP ${resp.status}: ${text.slice(0, 300)}`);
    } else if (text.includes('"published"') || text.includes('"error"')) {
      console.log(`[scheduler] Tick result: ${text}`);
    }
  } catch (err) {
    console.error('[scheduler] Tick failed:', err instanceof Error ? err.message : err);
  } finally {
    inFlight = false;
  }
}

// Run every minute (the web endpoint checks exact Europe/Istanbul publishHour & idempotency)
cron.schedule('* * * * *', () => {
  void tick();
});

// Keep initial check 15s after boot
setTimeout(() => {
  void tick();
}, 15000);
