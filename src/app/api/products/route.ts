import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { findP2mProductsLight, sanitizeProductImages } from '@/lib/p2mLightProducts';
import { getFallbackP2mProducts } from '@/lib/fallbackCatalogStore';
import { apiHandler } from '@/lib/utils';
import { ensureP2mSeeded } from '@/lib/p2mBootstrap';
import { getAuthenticatedEntityManager } from '@/lib/entityAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category')?.trim() || undefined;
  const availability = searchParams.get('availability')?.trim() || undefined;

  return apiHandler(
    async () => {
      try {
        await ensureP2mSeeded();
        const where: Record<string, any> = {};
        if (category) where.category = category;
        if (availability) where.availability = availability;

        const dbProducts = await findP2mProductsLight(where);
        // Retourner strictement ce qui est en base (même vide si l'admin a tout supprimé)
        return NextResponse.json(dbProducts, {
          headers: {
            'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=300',
          },
        });
      } catch (err) {
        console.error('Products GET DB fallback:', err);
        let fallback = getFallbackP2mProducts();
        if (category) fallback = fallback.filter((p: any) => p.category === category);
        if (availability) fallback = fallback.filter((p: any) => p.availability === availability);
        return fallback;
      }
    },
    'Products GET',
    undefined,
    false
  );
}

export async function POST(request: NextRequest) {
  const manager = await getAuthenticatedEntityManager('p2m');
  if (!manager) {
    return NextResponse.json({ error: 'Authentification P2M requise.' }, { status: 401 });
  }

  return apiHandler(async () => {
    await ensureP2mSeeded();
    const body = await request.json();
    const product = await prisma.product.create({
      data: body,
    });
    return sanitizeProductImages(product);
  }, 'Products POST');
}
