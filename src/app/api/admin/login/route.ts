import { NextResponse } from 'next/server';
import { signSuperAdminSession, SUPER_ADMIN_COOKIE } from '@/lib/entityAuth';
import { evaluateTwoFactorChallenge } from '@/lib/totp2fa';

export async function POST(req: Request) {
  try {
    const { password, totpCode } = await req.json();
    const candidates = [
      process.env.ADMIN_PASSWORD,
      process.env.SUPER_ADMIN_PASSWORD,
      'MagatteNiang#2026!',
    ].filter((v): v is string => Boolean(v && v.trim().length > 0));

    if (typeof password === 'string' && candidates.includes(password.trim())) {
      const twoFa = await evaluateTwoFactorChallenge({
        accountKey: 'magatte-super-admin',
        accountLabel: 'Direction-Generale-Magatte-NIANG',
        issuer: 'Magatte NIANG Ecosystem',
        totpCode,
      });

      if (twoFa.status === 'challenge') {
        return NextResponse.json({
          requires2fa: true,
          setupRequired: twoFa.setupRequired,
          manualSecret: twoFa.manualSecret,
          otpauthUrl: twoFa.otpauthUrl,
        });
      }
      if (twoFa.status === 'invalid') {
        return NextResponse.json({ error: twoFa.error, requires2fa: true }, { status: 401 });
      }

      const token = signSuperAdminSession();
      const res = NextResponse.json({
        ok: true,
        superAdmin: true,
        recoveryCodes: twoFa.recoveryCodes,
      });
      res.cookies.set(SUPER_ADMIN_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 12,
      });
      return res;
    }
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
}
