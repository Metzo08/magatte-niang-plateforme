import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const rawUrl = process.env.DATABASE_URL || '';
  let dbHost = 'none';
  if (rawUrl) {
    try {
      dbHost = new URL(rawUrl).hostname || 'invalid';
    } catch {
      dbHost = 'invalid-url';
    }
  }

  try {
    await prisma.$queryRawUnsafe('SELECT 1 AS ok');
    return NextResponse.json({
      ok: true,
      hasDatabaseUrl: Boolean(rawUrl),
      dbHost,
    });
  } catch (err: any) {
    return NextResponse.json({
      ok: false,
      hasDatabaseUrl: Boolean(rawUrl),
      dbHost,
      error: String(err?.message || 'Database unreachable').slice(0, 220),
    });
  }
}
