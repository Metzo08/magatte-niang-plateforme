import crypto from 'crypto';
import prisma from '@/lib/db';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
let tableEnsured = false;

function generateBase32Secret(byteLen = 20): string {
  const bytes = crypto.randomBytes(byteLen);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32ToBuffer(base32: string): Buffer {
  const cleaned = String(base32 || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpCode(secretBase32: string, timestampMs = Date.now(), stepSeconds = 30): string {
  const key = base32ToBuffer(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / stepSeconds);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(secretBase32: string, code: string, window = 1): boolean {
  const normalized = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalized)) return false;
  const now = Date.now();
  for (let w = -window; w <= window; w++) {
    const candidate = generateTotpCode(secretBase32, now + w * 30_000);
    if (crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(normalized))) {
      return true;
    }
  }
  return false;
}

export function buildOtpAuthUri(issuer: string, accountName: string, secret: string): string {
  const label = encodeURIComponent(`${issuer}:${accountName}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

function generateRecoveryCodes(): { plain: string[]; hashed: string[] } {
  const plain: string[] = [];
  const hashed: string[] = [];
  for (let i = 0; i < 8; i++) {
    const code = `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    plain.push(code);
    hashed.push(crypto.createHash('sha256').update(code).digest('hex'));
  }
  return { plain, hashed };
}

async function ensure2faTable() {
  if (tableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS entity_admin_2fa (
      account_key VARCHAR(120) PRIMARY KEY,
      totp_secret TEXT NOT NULL,
      totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      recovery_codes_hash TEXT NOT NULL DEFAULT '[]',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableEnsured = true;
}

interface TwoFaRow {
  account_key: string;
  totp_secret: string;
  totp_enabled: boolean;
  recovery_codes_hash: string;
}

async function getOrCreateAccount2fa(accountKey: string): Promise<TwoFaRow> {
  await ensure2faTable();
  const rows = await prisma.$queryRawUnsafe<TwoFaRow[]>(
    `SELECT account_key, totp_secret, totp_enabled, recovery_codes_hash FROM entity_admin_2fa WHERE account_key = $1 LIMIT 1`,
    accountKey
  );
  if (rows && rows.length > 0) return rows[0];

  const secret = generateBase32Secret(20);
  const { hashed } = generateRecoveryCodes();
  await prisma.$executeRawUnsafe(
    `INSERT INTO entity_admin_2fa (account_key, totp_secret, totp_enabled, recovery_codes_hash)
     VALUES ($1, $2, FALSE, $3)
     ON CONFLICT (account_key) DO NOTHING`,
    accountKey,
    secret,
    JSON.stringify(hashed)
  );
  const retry = await prisma.$queryRawUnsafe<TwoFaRow[]>(
    `SELECT account_key, totp_secret, totp_enabled, recovery_codes_hash FROM entity_admin_2fa WHERE account_key = $1 LIMIT 1`,
    accountKey
  );
  return retry[0] || { account_key: accountKey, totp_secret: secret, totp_enabled: false, recovery_codes_hash: JSON.stringify(hashed) };
}

export type TwoFactorResult =
  | {
      status: 'challenge';
      setupRequired: boolean;
      manualSecret?: string;
      otpauthUrl?: string;
    }
  | { status: 'invalid'; error: string }
  | { status: 'verified'; recoveryCodes: string[] | null };

/**
 * Évalue la 2ème étape d'authentification (2FA TOTP RFC 6238) pour n'importe quel compte
 * administrateur de l'écosystème Magatte NIANG.
 */
export async function evaluateTwoFactorChallenge(params: {
  accountKey: string;
  accountLabel: string;
  issuer?: string;
  totpCode?: string;
}): Promise<TwoFactorResult> {
  // Double authentification (2FA TOTP) désactivée par défaut sur demande client
  if (process.env.REQUIRE_ADMIN_2FA !== 'true') {
    return { status: 'verified', recoveryCodes: null };
  }
  const { accountKey, accountLabel, issuer = 'Magatte NIANG Ecosystem', totpCode } = params;
  const row = await getOrCreateAccount2fa(accountKey);
  const code = String(totpCode || '').trim().toUpperCase();

  if (!code) {
    const setupRequired = !row.totp_enabled;
    return {
      status: 'challenge',
      setupRequired,
      ...(setupRequired
        ? {
            manualSecret: row.totp_secret,
            otpauthUrl: buildOtpAuthUri(issuer, accountLabel, row.totp_secret),
          }
        : {}),
    };
  }

  let verified = verifyTotpCode(row.totp_secret, code, 1);
  let remainingHashes: string[] = [];
  try {
    remainingHashes = JSON.parse(row.recovery_codes_hash || '[]');
  } catch {
    remainingHashes = [];
  }

  if (!verified && /^[A-F0-9]{4}-[A-F0-9]{4}$/.test(code)) {
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const idx = remainingHashes.indexOf(codeHash);
    if (idx !== -1) {
      verified = true;
      remainingHashes.splice(idx, 1);
    }
  }

  if (!verified) {
    return {
      status: 'invalid',
      error: 'Code 2FA invalide ou expiré. Vérifiez votre application Google / Microsoft Authenticator.',
    };
  }

  let freshRecoveryCodes: string[] | null = null;
  if (!row.totp_enabled) {
    const generated = generateRecoveryCodes();
    freshRecoveryCodes = generated.plain;
    remainingHashes = generated.hashed;
  }

  await prisma.$executeRawUnsafe(
    `UPDATE entity_admin_2fa
     SET totp_enabled = TRUE, recovery_codes_hash = $2, updated_at = NOW()
     WHERE account_key = $1`,
    accountKey,
    JSON.stringify(remainingHashes)
  );

  return { status: 'verified', recoveryCodes: freshRecoveryCodes };
}
