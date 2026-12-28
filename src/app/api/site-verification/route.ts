import { NextRequest, NextResponse } from 'next/server';
import { getRequestSite } from '@/lib/site';
import { parseSeoSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Serves Google Search Console HTML-file verification (e.g. /google1234abcd.html) per domain.
export async function GET(req: NextRequest) {
  const file = (req.headers.get('x-verify-file') || '').trim();
  const { site } = await getRequestSite();
  const s = parseSeoSettings(site);
  const expected = (s.googleVerificationFile || '').trim();
  if (file && expected && file === expected) {
    return new NextResponse(`google-site-verification: ${expected}`, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
  return new NextResponse('Not Found', { status: 404 });
}
