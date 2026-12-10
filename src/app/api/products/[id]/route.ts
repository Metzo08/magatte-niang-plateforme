import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { PRODUCTS_P2M } from '@/data/initialData';
import { apiHandler } from '@/lib/utils';
import { ensureP2mSeeded, recordP2mAudit } from '@/lib/p2mBootstrap';
import { getAuthenticatedEntityManager, getRequestIp } from '@/lib/entityAuth';
import { findP2mProductsLight, sanitizeProductImages } from '@/lib/p2mLightProducts';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  return apiHandler(
    async () => {
      try {
        await ensureP2mSeeded();
        const products = await findP2mProductsLight({ id });
        const product = products[0];
        if (!product) {
          throw new Error('Product not found');
        }
        return product;
      } catch (err: any) {
        if (err?.message === 'Product not found') {
          throw err;
        }
        console.error('Product GET DB fallback:', err);
        const fallback = PRODUCTS_P2M.find((p) => p.id === id);
        if (fallback) {
          return fallback;
        }
        throw new Error('Product not found');
      }
    },
    'Product GET',
    undefined,
    false
  ).catch((error) => {
    if (error.message === 'Product not found') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const manager = await getAuthenticatedEntityManager('p2m');
  if (!manager) {
    return NextResponse.json({ error: 'Authentification P2M requise.' }, { status: 401 });
  }
  const { id } = await context.params;

  return apiHandler(async () => {
    await ensureP2mSeeded();
    const body = await request.json();
    const product = await prisma.product.update({
      where: { id },
      data: body,
    });
    await recordP2mAudit(
      'PRODUCT_UPDATED',
      manager.username,
      { id: product.id, ref: product.ref },
      getRequestIp(request)
    );
    return sanitizeProductImages(product);
  }, 'Product PUT');
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const manager = await getAuthenticatedEntityManager('p2m');
  if (!manager) {
    return NextResponse.json({ error: 'Authentification P2M requise.' }, { status: 401 });
  }
  const { id } = await context.params;

  return apiHandler(async () => {
    await ensureP2mSeeded();
    const existing = await prisma.product.delete({
      where: { id },
    });
    await recordP2mAudit(
      'PRODUCT_DELETE',
      manager.username,
      { id: existing.id, ref: existing.ref },
      getRequestIp(request)
    );
    return { success: true };
  }, 'Product DELETE');
}
