import { NextRequest } from 'next/server';
import { serveMediaFile } from '@/lib/media-serve';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  return serveMediaFile('blog', segments || []);
}
