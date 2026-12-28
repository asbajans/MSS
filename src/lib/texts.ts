import { getDb } from './db';
import { HOME_COPY } from './home-copy';
import { getDict } from './i18n';
import type { Locale } from './types';

export const HOME_IMAGE_DEFAULTS: Record<string, string> = {
  'img.hero': '/images/home/hero-patients.png',
  'img.implantGif': '/images/home/implant-journey.gif',
  'img.clinic1': '/images/about/clinic-room.jpg',
  'img.clinic2': '/images/about/waiting-room.jpg',
  'img.clinic3': '/images/about/equipment.jpg',
};

const SKIP_LEAF = new Set(['number', 'num']);

export function flatten(obj: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (typeof obj === 'string') {
    out[prefix] = obj;
  } else if (Array.isArray(obj)) {
    obj.forEach((v, i) => flatten(v, prefix ? `${prefix}.${i}` : String(i), out));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (SKIP_LEAF.has(k)) continue;
      flatten(v, prefix ? `${prefix}.${k}` : k, out);
    }
  }
  return out;
}

export function applyOverrides<T>(base: T, overrides: Record<string, string>): T {
  const clone = JSON.parse(JSON.stringify(base)) as T;
  for (const [path, value] of Object.entries(overrides)) {
    const parts = path.split('.');
    let cur: unknown = clone;
    for (let i = 0; i < parts.length - 1; i++) {
      if (cur == null || typeof cur !== 'object') {
        cur = null;
        break;
      }
      cur = (cur as Record<string, unknown>)[parts[i]];
    }
    const last = parts[parts.length - 1];
    if (cur && typeof cur === 'object' && typeof (cur as Record<string, unknown>)[last] === 'string') {
      (cur as Record<string, unknown>)[last] = value;
    }
  }
  return clone;
}

export function getTextOverrides(siteId: number, locale: string, group: 'home' | 'ui'): Record<string, string> {
  const rows = getDb()
    .prepare('SELECT key, value FROM site_texts WHERE site_id = ? AND locale = ? AND key LIKE ?')
    .all(siteId, locale, `${group}:%`) as Array<{ key: string; value: string }>;
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key.slice(group.length + 1)] = r.value;
  return out;
}

export function getHomeCopy(siteId: number, locale: Locale) {
  return applyOverrides(HOME_COPY[locale], getTextOverrides(siteId, locale, 'home'));
}

export function getHomeImages(siteId: number, locale: Locale): Record<string, string> {
  return { ...HOME_IMAGE_DEFAULTS, ...getTextOverrides(siteId, locale, 'home') };
}

export function getSiteDict(siteId: number, locale: Locale) {
  return applyOverrides(getDict(locale), getTextOverrides(siteId, locale, 'ui'));
}

export function listEditableFields(siteId: number, locale: Locale, group: 'home' | 'ui') {
  const overrides = getTextOverrides(siteId, locale, group);
  const defaults =
    group === 'home'
      ? { ...flatten(HOME_COPY[locale]), ...HOME_IMAGE_DEFAULTS }
      : flatten(getDict(locale));
  return Object.entries(defaults).map(([key, def]) => ({
    key,
    default: def,
    value: overrides[key] ?? '',
  }));
}
