import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  clearEntityFailedLogins,
  ENTITY_AUTH_MAP,
  getAuthenticatedEntityManager,
  getRequestIp,
  isEntityLoginRateLimited,
  ManagedEntityId,
  recordEntityFailedLogin,
  signEntitySession,
  signSuperAdminSession,
  SUPER_ADMIN_COOKIE,
  verifyEntityFallbackCredentials,
  verifySuperAdminCredentials,
} from '@/lib/entityAuth';
import { evaluateTwoFactorChallenge } from '@/lib/totp2fa';

const ALLOWED: ManagedEntityId[] = ['sbs-labo', 'serma-btp', 'sbs-group', 'pgt'];
const loginSchema = z.object({
  username: z.string().trim().min(1).max(80).optional(),
  password: z.string().min(1).max(200),
  totpCode: z.string().trim().max(24).optional(),
});

function resolveEntity(raw: string): ManagedEntityId | null {
  return ALLOWED.includes(raw as ManagedEntityId) ? (raw as ManagedEntityId) : null;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ entityId: string }> }
) {
  const { entityId: raw } = await context.params;
  const entityId = resolveEntity(raw);
  if (!entityId) return NextResponse.json({ error: 'Entité invalide' }, { status: 404 });

  const manager = await getAuthenticatedEntityManager(entityId);
  if (!manager) return NextResponse.json({ authenticated: false });

  return NextResponse.json({ authenticated: true, manager });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ entityId: string }> }
) {
  const { entityId: raw } = await context.params;
  const entityId = resolveEntity(raw);
  if (!entityId) return NextResponse.json({ error: 'Entité invalide' }, { status: 404 });

  const ip = getRequestIp(req);
  if (isEntityLoginRateLimited(entityId, ip)) {
    return NextResponse.json(
      { error: 'Trop de tentatives échouées. Veuillez patienter 15 minutes.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Identifiant et mot de passe requis.' }, { status: 400 });
    }

    const cfg = ENTITY_AUTH_MAP[entityId];
    const username = parsed.data.username || cfg.defaultUsername;
    const isSuper = verifySuperAdminCredentials(username, parsed.data.password);
    const valid = isSuper || verifyEntityFallbackCredentials(entityId, username, parsed.data.password);

    if (!valid) {
      recordEntityFailedLogin(entityId, ip);
      return NextResponse.json({ error: 'Identifiant ou mot de passe incorrect.' }, { status: 401 });
    }

    const twoFa = await evaluateTwoFactorChallenge({
      accountKey: isSuper ? 'magatte-super-admin' : `entity-${entityId}-${username.toLowerCase()}`,
      accountLabel: isSuper ? 'Magatte-Super-Admin' : `${entityId.toUpperCase()}-${username}`,
      issuer: 'Magatte NIANG Ecosystem',
      totpCode: parsed.data.totpCode,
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
      recordEntityFailedLogin(entityId, ip);
      return NextResponse.json({ error: twoFa.error, requires2fa: true }, { status: 401 });
    }

    clearEntityFailedLogins(entityId, ip);
    const token = signEntitySession({
      sub: isSuper ? 'magatte-super-admin' : `${entityId}-manager`,
      username: isSuper ? 'magatte-niang' : username,
      displayName: isSuper ? 'Magatte NIANG (Super Admin)' : cfg.displayName,
      role: cfg.role,
      entityId,
    });

    const res = NextResponse.json({
      authenticated: true,
      superAdmin: isSuper,
      recoveryCodes: twoFa.recoveryCodes,
      manager: {
        username: isSuper ? 'magatte-niang' : username,
        displayName: isSuper ? 'Magatte NIANG (Super Admin)' : cfg.displayName,
        role: cfg.role,
        entityId,
      },
    });
    res.cookies.set(cfg.cookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12,
    });
    if (isSuper) {
      res.cookies.set(SUPER_ADMIN_COOKIE, signSuperAdminSession(), {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 12,
      });
    }
    return res;
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ entityId: string }> }
) {
  const { entityId: raw } = await context.params;
  const entityId = resolveEntity(raw);
  if (!entityId) return NextResponse.json({ error: 'Entité invalide' }, { status: 404 });

  const cfg = ENTITY_AUTH_MAP[entityId];
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(cfg.cookieName);
  return res;
}
