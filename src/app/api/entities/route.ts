import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { ENTITIES } from '@/data/initialData';
import { apiHandler } from '@/lib/utils';
import { requireAnyAdminAuth } from '@/lib/adminGuard';

export async function GET() {
  try {
    const entities = await Promise.race([
      prisma.entity.findMany({
        orderBy: { name: 'asc' },
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('DB_TIMEOUT')), 400)),
    ]);

    if (entities && (entities as any[]).length > 0) {
      const merged = ENTITIES.map((staticItem) => {
        const dbItem = (entities as any[]).find((e) => e.id === staticItem.id);
        return dbItem ? { ...dbItem, ...staticItem } : staticItem;
      });
      return NextResponse.json(merged, {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=600',
        },
      });
    }
  } catch {
    // Si la DB est lente ou indisponible, fallback direct sans latence
  }

  return NextResponse.json(ENTITIES, {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=600',
    },
  });
}

export async function POST(request: NextRequest) {
  const denied = await requireAnyAdminAuth();
  if (denied) return denied;
  return apiHandler(
    async () => {
      const body = await request.json();
      const entity = await prisma.entity.create({
        data: body,
      });
      return entity;
    },
    'Entities POST'
  );
}
