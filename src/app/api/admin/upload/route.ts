import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb, getMediaDir } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const siteId = Number(formData.get('siteId')) || 1;
    if (!file) return NextResponse.json({ error: 'Dosya seçilmedi.' }, { status: 400 });

    const allowed = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
    const origExt = path.extname(file.name).toLowerCase() || '.webp';
    if (!allowed.has(origExt)) {
      return NextResponse.json({ error: 'Yalnızca JPG, PNG, WEBP veya GIF yüklenebilir.' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const fileName = `${crypto.randomBytes(12).toString('hex')}${origExt}`;
    const destDir = path.join(getMediaDir(), 'blog');
    fs.mkdirSync(destDir, { recursive: true });
    fs.writeFileSync(path.join(destDir, fileName), buf);

    const publicUrl = `/api/uploads/${fileName}`;
    getDb()
      .prepare(
        'INSERT OR REPLACE INTO media_assets (site_id, category, local_path, public_url, original_url, size_kb, alt_text) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(siteId, 'Uploaded', `blog/${fileName}`, publicUrl, '', Math.round((buf.length / 1024) * 10) / 10, file.name);

    return NextResponse.json({ ok: true, url: publicUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Upload failed' }, { status: 500 });
  }
}
