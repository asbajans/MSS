import { NextRequest, NextResponse } from 'next/server';
import { getRequestSite } from '@/lib/site';
import { ensureIndexNowKey } from '@/lib/indexing';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const provided = req.nextUrl.searchParams.get('key') || '';
  const { site } = await getRequestSite();
  const key = ensureIndexNowKey(site);
  if (provided === key) {
    return new NextResponse(key, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  return new NextResponse('Not Found', { status: 404 });
}
