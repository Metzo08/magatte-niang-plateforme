import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { ensureNeonTablesExist } from '@/lib/ensureNeonSchema';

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
    await ensureNeonTablesExist();

    const [productCount, logistikCount, sbsProductCount] = await Promise.all([
      prisma.product.count().catch(() => 0),
      prisma.logistikEquipment.count().catch(() => 0),
      prisma.sbsProduct.count().catch(() => 0),
    ]);

    return NextResponse.json({
      ok: true,
      schemaReady: true,
      hasDatabaseUrl: Boolean(rawUrl),
      dbHost,
      productCount,
      logistikCount,
      sbsProductCount,
    });
  } catch (err: any) {
    return NextResponse.json({
      ok: false,
      schemaReady: false,
      hasDatabaseUrl: Boolean(rawUrl),
      dbHost,
      error: String(err?.message || 'Database unreachable').slice(0, 220),
    });
  }
}
