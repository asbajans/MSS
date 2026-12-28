import { NextRequest, NextResponse } from 'next/server';

const LOCALE_PREFIX = /^\/(tr|en|de|ar)(\/|$)/;

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Skip Next internals, static media, API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/images/') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  // Root redirects cleanly (301) to /tr
  if (pathname === '/') {
    const url = req.nextUrl.clone();
    url.pathname = '/tr';
    return NextResponse.redirect(url, 301);
  }

  // Strip trailing slash on non-root paths to avoid duplicate URLs (301)
  if (pathname.length > 1 && pathname.endsWith('/')) {
    const clean = pathname.replace(/\/+$/, '');
    return NextResponse.redirect(new URL(`${clean}${search || ''}`, req.url), 301);
  }

  // Google Search Console HTML-file verification
  if (/^\/google[a-z0-9]+\.html$/i.test(pathname)) {
    const vh = new Headers(req.headers);
    vh.set('x-verify-file', pathname.slice(1));
    return NextResponse.rewrite(new URL('/api/site-verification', req.url), {
      request: { headers: vh },
    });
  }

  // Markdown views for AI crawlers: /{lang}/blog/{slug}.md, /{lang}/tedaviler/{slug}.md
  if (pathname.endsWith('.md') && LOCALE_PREFIX.test(pathname)) {
    const mdHeaders = new Headers(req.headers);
    mdHeaders.set('x-md-path', pathname.slice(0, -3));
    return NextResponse.rewrite(new URL('/api/geo/markdown', req.url), {
      request: { headers: mdHeaders },
    });
  }

  // Forward pathname & host for Server Components
  const reqHeaders = new Headers(req.headers);
  reqHeaders.set('x-pathname', pathname);
  reqHeaders.set('x-search', search || '');
  const localeMatch = pathname.match(LOCALE_PREFIX);
  if (localeMatch) {
    reqHeaders.set('x-locale', localeMatch[1]);
  }

  return NextResponse.next({
    request: { headers: reqHeaders },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
