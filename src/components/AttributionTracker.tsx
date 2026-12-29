'use client';

import { useEffect } from 'react';

export const ATTRIBUTION_STORAGE_KEY = 'saatci_attribution';

export interface StoredAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  fbclid?: string;
  gclid?: string;
  ttclid?: string;
  landingPage?: string;
  referrer?: string;
}

export function readAttribution(): StoredAttribution {
  if (typeof window === 'undefined') return {};
  let stored: StoredAttribution = {};
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (raw) stored = JSON.parse(raw) as StoredAttribution;
  } catch {
    stored = {};
  }
  const sp = new URLSearchParams(window.location.search);
  const pick = (param: string, fallback?: string) => sp.get(param) || fallback || undefined;
  return {
    utmSource: pick('utm_source', stored.utmSource),
    utmMedium: pick('utm_medium', stored.utmMedium),
    utmCampaign: pick('utm_campaign', stored.utmCampaign),
    utmTerm: pick('utm_term', stored.utmTerm),
    utmContent: pick('utm_content', stored.utmContent),
    fbclid: pick('fbclid', stored.fbclid),
    gclid: pick('gclid', stored.gclid),
    ttclid: pick('ttclid', stored.ttclid),
    landingPage: stored.landingPage || window.location.href,
    referrer: stored.referrer || document.referrer || undefined,
  };
}

export function AttributionTracker() {
  useEffect(() => {
    try {
      const existingRaw = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
      const existing: StoredAttribution = existingRaw ? JSON.parse(existingRaw) : {};
      const sp = new URLSearchParams(window.location.search);
      const hasCampaignParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'ttclid'].some((k) => sp.has(k));

      if (!existingRaw || hasCampaignParams) {
        const next: StoredAttribution = {
          utmSource: sp.get('utm_source') || existing.utmSource || undefined,
          utmMedium: sp.get('utm_medium') || existing.utmMedium || undefined,
          utmCampaign: sp.get('utm_campaign') || existing.utmCampaign || undefined,
          utmTerm: sp.get('utm_term') || existing.utmTerm || undefined,
          utmContent: sp.get('utm_content') || existing.utmContent || undefined,
          fbclid: sp.get('fbclid') || existing.fbclid || undefined,
          gclid: sp.get('gclid') || existing.gclid || undefined,
          ttclid: sp.get('ttclid') || existing.ttclid || undefined,
          landingPage: existing.landingPage || window.location.href,
          referrer: existing.referrer || document.referrer || undefined,
        };
        window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  return null;
}
