import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getAuthenticatedEntityManager, getRequestIp } from '@/lib/entityAuth';
import { ensureP2mSeeded, recordP2mAudit } from '@/lib/p2mBootstrap';
import { sanitizeProductImages } from '@/lib/p2mLightProducts';
import {
  computeP2mAvailability,
  defaultAlertThreshold,
  inferP2mStockKind,
} from '@/lib/p2mStock';
import {
  createFallbackP2mProduct,
  deleteFallbackP2mProduct,
  updateFallbackP2mProduct,
} from '@/lib/fallbackCatalogStore';

const createProductSchema = z.object({
  ref: z.string().trim().max(50).optional().default(""),
  name: z.string().trim().min(2).max(180),
  category: z.string().trim().min(2).max(100),
  subCategory: z.string().trim().max(100).default('Standard'),
  brand: z.string().trim().min(1).max(100),
  dimensions: z.string().trim().max(100).default(''),
  material: z.string().trim().max(100).default(''),
  finish: z.string().trim().max(100).default(''),
  color: z.string().trim().max(100).default(''),
  usage: z.string().trim().max(150).default(''),
  unit: z.string().trim().max(40).default('pièce'),
  packaging: z.string().trim().max(80).default(''),
  origin: z.string().trim().max(80).default('Importation'),
  indicativePriceFCFA: z.number().min(0).default(0),
  isPriceVisible: z.boolean().default(true),
  availability: z.string().trim().default('En stock'),
  leadTime: z.string().trim().default('Sous 48h'),
  imageUrl: z.string().trim().optional(),
  stockKind: z.enum(['carreaux_m2', 'accessoire_piece']).optional(),
  stockQty: z.number().min(0).optional(),
  alertThreshold: z.number().min(0).optional(),
});


async function ensureUniqueP2mRef(preferred?: string): Promise<string> {
  const normalized = String(preferred || "").trim().toUpperCase();
  const generated = `P2M-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  if (!normalized) return generated;
  try {
    const existing = await prisma.product.findUnique({ where: { ref: normalized } });
    return existing ? generated : normalized;
  } catch {
    return normalized;
  }
}
export async function POST(req: Request) {
  const manager = await getAuthenticatedEntityManager('p2m');
  if (!manager) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  let body: any = null;
  try {
    body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données produit P2M invalides.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const managedRef = await ensureUniqueP2mRef(d.ref);
    const stockKind = inferP2mStockKind({
      stockKind: d.stockKind,
      category: d.category,
      subCategory: d.subCategory,
      name: d.name,
      unit: d.unit,
    });
    const alertThreshold =
      d.alertThreshold !== undefined ? d.alertThreshold : defaultAlertThreshold(stockKind);
    const stockQty = d.stockQty !== undefined ? Math.max(0, d.stockQty) : 0;
    const computedAvailability =
      d.availability === 'Sur commande'
        ? 'Sur commande'
        : d.stockQty !== undefined
        ? computeP2mAvailability(stockQty, alertThreshold)
        : d.availability;

    try {
      await ensureP2mSeeded();
      const product = await prisma.product.create({
        data: {
          id: `p2m-prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ref: managedRef,
          name: d.name,
          category: d.category,
          subCategory: d.subCategory,
          brand: d.brand,
          dimensions: d.dimensions,
          material: d.material,
          finish: d.finish,
          color: d.color,
          usage: d.usage,
          unit: d.unit,
          packaging: d.packaging,
          origin: d.origin,
          indicativePriceFCFA: d.indicativePriceFCFA,
          isPriceVisible: d.isPriceVisible,
          availability: computedAvailability,
          leadTime: d.leadTime,
          images: d.imageUrl ? ([d.imageUrl] as any) : (['/p2m-blocks/bloc-carrelage.jpg'] as any),
          specs: {
            Marque: d.brand,
            Dimensions: d.dimensions,
            Finition: d.finish,
            stockKind,
            stockQty,
            alertThreshold,
          } as any,
        },
      });
      await recordP2mAudit(
        'PRODUCT_CREATED',
        manager.username,
        { ref: product.ref, name: product.name, stockQty, stockKind },
        getRequestIp(req)
      );
      return NextResponse.json({ product: sanitizeProductImages(product) }, { status: 201 });
    } catch {
      const product = createFallbackP2mProduct({
        ...d,
        ref: managedRef,
        availability: computedAvailability,
        stockKind,
        stockQty,
        alertThreshold,
      });
      return NextResponse.json({ product, dbOfflineMode: true }, { status: 201 });
    }
  } catch (err) {
    console.error('P2M product POST error:', err);
    return NextResponse.json({ error: 'Impossible de créer ce produit.' }, { status: 400 });
  }
}

export async function PUT(req: Request) {
  const manager = await getAuthenticatedEntityManager('p2m');
  if (!manager) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  let body: any = null;
  try {
    body = await req.json();
    const {
      id,
      ref,
      name,
      category,
      subCategory,
      brand,
      dimensions,
      material,
      finish,
      usage,
      packaging,
      indicativePriceFCFA,
      isPriceVisible,
      availability,
      leadTime,
      unit,
      imageUrl,
      stockKind,
      stockQty,
      alertThreshold,
    } = body;
    if (!id) {
      return NextResponse.json({ error: 'ID produit requis.' }, { status: 400 });
    }

    try {
      await ensureP2mSeeded();
      const existing = await prisma.product.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ error: 'Produit P2M introuvable.' }, { status: 404 });
      }

      const prevSpecs =
        existing.specs && typeof existing.specs === 'object'
          ? (existing.specs as Record<string, any>)
          : {};
      const resolvedKind = inferP2mStockKind({
        stockKind: stockKind ?? prevSpecs.stockKind,
        category: category ?? existing.category,
        subCategory: subCategory ?? existing.subCategory,
        name: name ?? existing.name,
        unit: unit ?? existing.unit,
      });
      const resolvedThreshold =
        alertThreshold !== undefined
          ? Math.max(0, Number(alertThreshold) || 0)
          : prevSpecs.alertThreshold !== undefined
          ? Number(prevSpecs.alertThreshold)
          : defaultAlertThreshold(resolvedKind);
      const resolvedQty =
        stockQty !== undefined
          ? Math.max(0, Number(stockQty) || 0)
          : prevSpecs.stockQty !== undefined
          ? Number(prevSpecs.stockQty)
          : 0;

      const nextAvailability =
        availability === 'Sur commande'
          ? 'Sur commande'
          : stockQty !== undefined
          ? computeP2mAvailability(resolvedQty, resolvedThreshold)
          : availability !== undefined
          ? String(availability).trim()
          : existing.availability;

      const nextSpecs = {
        ...prevSpecs,
        ...(brand !== undefined ? { Marque: String(brand).trim() } : {}),
        ...(dimensions !== undefined ? { Dimensions: String(dimensions).trim() } : {}),
        stockKind: resolvedKind,
        stockQty: resolvedQty,
        alertThreshold: resolvedThreshold,
      };

      const trimmedImageUrl = imageUrl !== undefined ? String(imageUrl).trim() : undefined;
      const shouldUpdateImages =
        trimmedImageUrl !== undefined && !trimmedImageUrl.startsWith('/api/products/');

      const product = await prisma.product.update({
        where: { id },
        data: {
          ...(ref !== undefined && String(ref).trim() ? { ref: String(ref).trim().toUpperCase() } : {}),
          ...(name !== undefined ? { name: String(name).trim() } : {}),
          ...(category !== undefined ? { category: String(category).trim() } : {}),
          ...(subCategory !== undefined ? { subCategory: String(subCategory).trim() } : {}),
          ...(brand !== undefined ? { brand: String(brand).trim() } : {}),
          ...(dimensions !== undefined ? { dimensions: String(dimensions).trim() } : {}),
          ...(material !== undefined ? { material: String(material).trim() } : {}),
          ...(finish !== undefined ? { finish: String(finish).trim() } : {}),
          ...(usage !== undefined ? { usage: String(usage).trim() } : {}),
          ...(packaging !== undefined ? { packaging: String(packaging).trim() } : {}),
          ...(indicativePriceFCFA !== undefined ? { indicativePriceFCFA: Number(indicativePriceFCFA) } : {}),
          ...(isPriceVisible !== undefined ? { isPriceVisible: Boolean(isPriceVisible) } : {}),
          availability: nextAvailability,
          ...(leadTime !== undefined ? { leadTime: String(leadTime).trim() } : {}),
          ...(unit !== undefined ? { unit: String(unit).trim() } : {}),
          ...(shouldUpdateImages ? { images: trimmedImageUrl ? ([trimmedImageUrl] as any) : ([] as any) } : {}),
          specs: nextSpecs as any,
        },
      });

      await recordP2mAudit(
        'PRODUCT_UPDATED',
        manager.username,
        {
          id: product.id,
          ref: product.ref,
          price: product.indicativePriceFCFA,
          availability: product.availability,
          stockQty: resolvedQty,
        },
        getRequestIp(req)
      );
      return NextResponse.json({ product: sanitizeProductImages(product) });
    } catch {
      const product = updateFallbackP2mProduct(body);
      return NextResponse.json({ product, dbOfflineMode: true });
    }
  } catch (err) {
    console.error('P2M product PUT error:', err);
    return NextResponse.json({ error: 'Erreur mise à jour produit P2M.' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const manager = await getAuthenticatedEntityManager('p2m');
  if (!manager) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID requis.' }, { status: 400 });
    }

    try {
      await ensureP2mSeeded();
      const existing = await prisma.product.delete({ where: { id } });
      await recordP2mAudit('PRODUCT_DELETE', manager.username, { id: existing.id, ref: existing.ref }, getRequestIp(req));
      return NextResponse.json({ ok: true });
    } catch {
      deleteFallbackP2mProduct(id);
      return NextResponse.json({ ok: true, dbOfflineMode: true });
    }
  } catch (err) {
    console.error('P2M product DELETE error:', err);
    return NextResponse.json({ error: 'Erreur suppression produit P2M.' }, { status: 400 });
  }
}
