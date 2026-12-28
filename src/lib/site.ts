import { headers } from 'next/headers';
import { getDb } from './db';
import type { Site, SiteDomain } from './types';

export function normalizeHostname(rawHost: string | null | undefined): string {
  if (!rawHost) return '';
  const first = rawHost.split(',')[0].trim().toLowerCase();
  // Strip IPv6 brackets or port
  if (first.startsWith('[')) {
    const end = first.indexOf(']');
    return end > -1 ? first.slice(0, end + 1) : first;
  }
  return first.split(':')[0];
}

export function isLocalHost(hostname: string): boolean {
  return (
    !hostname ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname === 'web' ||
    /^\d+\.\d+\.\d+\.\d+$/.test(hostname)
  );
}

export function resolveSiteByHost(rawHost: string | null | undefined): {
  site: Site;
  hostname: string;
  redirectAlias?: SiteDomain;
} {
  const db = getDb();
  const hostname = normalizeHostname(rawHost);

  if (hostname) {
    const direct = db
      .prepare('SELECT * FROM sites WHERE lower(primary_domain) = ?')
      .get(hostname) as Site | undefined;
    if (direct) return { site: direct, hostname };

    const alias = db
      .prepare('SELECT * FROM site_domains WHERE lower(hostname) = ?')
      .get(hostname) as SiteDomain | undefined;
    if (alias) {
      const parent = db
        .prepare('SELECT * FROM sites WHERE id = ?')
        .get(alias.site_id) as Site | undefined;
      if (parent) {
        return {
          site: parent,
          hostname,
          redirectAlias: alias.redirect_to_primary ? alias : undefined,
        };
      }
    }

    // Try with/without www.
    const alt = hostname.startsWith('www.') ? hostname.slice(4) : `www.${hostname}`;
    const altSite = db
      .prepare('SELECT * FROM sites WHERE lower(primary_domain) = ?')
      .get(alt) as Site | undefined;
    if (altSite) return { site: altSite, hostname };
  }

  const def = db
    .prepare('SELECT * FROM sites ORDER BY is_default DESC, id ASC LIMIT 1')
    .get() as Site | undefined;
  if (!def) {
    throw new Error('No site configured in database. Run: npm run import');
  }
  return { site: def, hostname };
}

export async function getRequestSite(): Promise<{
  site: Site;
  origin: string;
  hostname: string;
}> {
  const h = await headers();
  const rawHost = h.get('x-forwarded-host') || h.get('host') || 'localhost:5500';
  const proto = h.get('x-forwarded-proto') || (isLocalHost(normalizeHostname(rawHost)) ? 'http' : 'https');
  const { site, hostname } = resolveSiteByHost(rawHost);

  const origin = isLocalHost(hostname)
    ? `${proto}://${rawHost.split(',')[0].trim()}`
    : `https://${site.primary_domain}`;

  return { site, origin, hostname };
}

export function getCanonicalOrigin(site: Site, reqOrigin?: string): string {
  // Always use site's primary HTTPS domain for SEO canonical/sitemap/hreflang unless explicitly local preview
  if (reqOrigin && reqOrigin.startsWith('http://localhost')) {
    return `https://${site.primary_domain}`;
  }
  return `https://${site.primary_domain}`;
}

export function safeDecodePath(rawPath: string): string {
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

/**
 * Encodes each path segment to match the exact URL encoding used in Tum_URL_ve_SEO_Haritasi
 * (preserves parentheses `(dsd)` and slashes `/`, encodes Turkish/Arabic UTF-8).
 */
export function encodePathSegments(decodedPath: string): string {
  if (!decodedPath || decodedPath === '/') return '/';
  return decodedPath
    .split('/')
    .map((seg, i) => {
      if (i === 0 && seg === '') return '';
      return encodeURIComponent(seg).replace(/%28/g, '(').replace(/%29/g, ')');
    })
    .join('/');
}

export function buildAbsoluteUrl(origin: string, decodedPath: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const encoded = encodePathSegments(decodedPath.startsWith('/') ? decodedPath : `/${decodedPath}`);
  return `${cleanOrigin}${encoded}`;
}
