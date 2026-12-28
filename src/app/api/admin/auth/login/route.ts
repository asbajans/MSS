import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdmin, setAdminCookie, signSessionToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = (await req.json()) as { username?: string; password?: string };
    const admin = authenticateAdmin(String(username || '').trim(), String(password || ''));
    if (!admin) {
      return NextResponse.json({ error: 'Kullanıcı adı veya şifre hatalı.' }, { status: 401 });
    }
    const token = signSessionToken(admin);
    const res = NextResponse.json({ ok: true, user: admin });
    setAdminCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login error' },
      { status: 500 }
    );
  }
}
