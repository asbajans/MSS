import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getMediaDir } from '@/lib/db';

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.pdf': 'application/pdf',
};

export function serveMediaFile(subdir: 'site' | 'blog', segments: string[]): NextResponse {
  const base = path.resolve(getMediaDir(), subdir);
  const safeSegments = segments.map((s) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  });
  const target = path.resolve(base, ...safeSegments);
  if (!target.startsWith(base + path.sep) && target !== base) {
    return new NextResponse('Forbidden', { status: 403 });
  }
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    return new NextResponse('Not Found', { status: 404 });
  }
  const ext = path.extname(target).toLowerCase();
  const data = fs.readFileSync(target);
  return new NextResponse(data, {
    status: 200,
    headers: {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
