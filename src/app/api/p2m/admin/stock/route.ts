import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getAuthenticatedEntityManager, getRequestIp } from '@/lib/entityAuth';
import { ensureP2mSeeded, recordP2mAudit } from '@/lib/p2mBootstrap';
import { findP2mProductsLight, sanitizeProductImages } from '@/lib/p2mLightProducts';
import {
  computeP2mAvailability,
  defaultAlertThreshold,
  extractP2mStock,
  inferP2mStockKind,
} from '@/lib/p2mStock';

export const dynamic = 'force-dynamic';

const adjustSchema = z.object({
  action: z.literal('adjust'),
  productId: z.string().min(1),
  mode: z.enum(['set', 'add']).default('set'),
  qty: z.number(),
  stockKind: z.enum(['carreaux_m2', 'accessoire_piece']).optional(),
  alertThreshold: z.number().min(0).optional(),
});

const invoiceLineSchema = z.object({
  ref: z.string().optional(),
  description: z.string().optional(),
  qty: z.number().nonnegative(),
});

const syncInvoiceSchema = z.object({
  action: z.literal('syncInvoiceSale'),
  invoiceCode: z.string().optional(),
  previousLines: z.array(invoiceLineSchema).default([]),
  nextLines: z.array(invoiceLineSchema).default([]),
});

function matchProductForLine(
  products: any[],
  line: { ref?: string; description?: string }
): any | null {
  const ref = String(line.ref || '').trim().toUpperCase();
  if (ref) {
    const byRef = products.find((p) => String(p.ref || '').toUpperCase() === ref);
    if (byRef) return byRef;
  }

  const desc = String(line.description || '').trim();
  if (!desc) return null;

  const bracketMatch = desc.match(/^\[([A-Za-z0-9\-_]+)\]/);
  if (bracketMatch?.[1]) {
    const bracketRef = bracketMatch[1].toUpperCase();
    const byBracket = products.find((p) => String(p.ref || '').toUpperCase() === bracketRef);
    if (byBracket) return byBracket;
  }

  const dashPrefix = desc.split('—')[0]?.trim().toUpperCase();
  if (dashPrefix) {
    const byDash = products.find((p) => String(p.ref || '').toUpperCase() === dashPrefix);
    if (byDash) return byDash;
  }

  const descLower = desc.toLowerCase();
  return (
    products.find((p) => String(p.name || '').trim().toLowerCase() === descLower) ||
    products.find((p) => descLower.includes(String(p.name || '').trim().toLowerCase())) ||
    null
  );
}

export async function POST(req: Request) {
  const manager = await getAuthenticatedEntityManager('p2m');
  if (!manager) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    await ensureP2mSeeded();

    if (body?.action === 'adjust') {
      const parsed = adjustSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Paramètres stock invalides.' }, { status: 400 });
      }
      const { productId, mode, qty, stockKind, alertThreshold } = parsed.data;
      const existing = await prisma.product.findUnique({ where: { id: productId } });
      if (!existing) {
        return NextResponse.json({ error: 'Produit P2M introuvable.' }, { status: 404 });
      }

      const currentStock = extractP2mStock(existing);
      const nextKind = stockKind ?? currentStock.stockKind;
      const nextThreshold =
        alertThreshold !== undefined
          ? Math.max(0, alertThreshold)
          : currentStock.alertThreshold || defaultAlertThreshold(nextKind);

      const nextQty =
        mode === 'add'
          ? Math.max(0, Number((currentStock.stockQty + qty).toFixed(2)))
          : Math.max(0, Number(qty.toFixed(2)));

      const prevSpecs =
        existing.specs && typeof existing.specs === 'object'
          ? (existing.specs as Record<string, any>)
          : {};
      const nextAvailability =
        existing.availability === 'Sur commande' && nextQty === 0
          ? 'Sur commande'
          : computeP2mAvailability(nextQty, nextThreshold);

      const updated = await prisma.product.update({
        where: { id: productId },
        data: {
          availability: nextAvailability,
          specs: {
            ...prevSpecs,
            stockKind: nextKind,
            stockQty: nextQty,
            alertThreshold: nextThreshold,
          } as any,
        },
      });

      await recordP2mAudit(
        'STOCK_UPDATED',
        manager.username,
        {
          ref: updated.ref,
          name: updated.name,
          previousQty: currentStock.stockQty,
          nextQty,
          unitLabel: nextKind === 'carreaux_m2' ? 'm²' : 'produits',
        },
        getRequestIp(req)
      );

      const allProducts = await findP2mProductsLight();
      const activeAlerts = allProducts
        .map((p) => ({ p, info: extractP2mStock(p) }))
        .filter((x) => x.info.isAlert)
        .map((x) => ({
          id: x.p.id,
          ref: x.p.ref,
          name: x.p.name,
          stockKind: x.info.stockKind,
          stockQty: x.info.stockQty,
          alertThreshold: x.info.alertThreshold,
          unitLabel: x.info.unitLabel,
        }));

      return NextResponse.json({ product: sanitizeProductImages(updated), products: allProducts, activeAlerts });
    }

    if (body?.action === 'syncInvoiceSale') {
      const parsed = syncInvoiceSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Lignes facture invalides.' }, { status: 400 });
      }
      const { previousLines, nextLines, invoiceCode } = parsed.data;
      const products = await findP2mProductsLight();

      // Delta positif = à restituer ; Delta négatif = à déduire du stock
      const deltaByProductId = new Map<string, number>();

      for (const line of previousLines) {
        const match = matchProductForLine(products, line);
        if (!match) continue;
        deltaByProductId.set(
          match.id,
          (deltaByProductId.get(match.id) || 0) + (Number(line.qty) || 0)
        );
      }

      for (const line of nextLines) {
        const match = matchProductForLine(products, line);
        if (!match) continue;
        deltaByProductId.set(
          match.id,
          (deltaByProductId.get(match.id) || 0) - (Number(line.qty) || 0)
        );
      }

      const triggeredAlerts: Array<{
        id: string;
        ref: string;
        name: string;
        stockKind: string;
        stockQty: number;
        alertThreshold: number;
        unitLabel: string;
      }> = [];

      for (const [prodId, delta] of deltaByProductId.entries()) {
        if (Math.abs(delta) < 1e-6) continue;
        const prod = products.find((p) => p.id === prodId);
        if (!prod) continue;

        const info = extractP2mStock(prod);
        const kind = inferP2mStockKind({
          stockKind: info.stockKind,
          category: prod.category,
          subCategory: prod.subCategory,
          name: prod.name,
          unit: prod.unit,
        });
        const nextQty = Math.max(0, Number((info.stockQty + delta).toFixed(2)));
        const nextAvailability = computeP2mAvailability(nextQty, info.alertThreshold);
        const prevSpecs =
          prod.specs && typeof prod.specs === 'object'
            ? (prod.specs as Record<string, any>)
            : {};

        await prisma.product.update({
          where: { id: prod.id },
          data: {
            availability: nextAvailability,
            specs: {
              ...prevSpecs,
              stockKind: kind,
              stockQty: nextQty,
              alertThreshold: info.alertThreshold,
            } as any,
          },
        });

        await recordP2mAudit(
          'STOCK_SALE_DEDUCTED',
          manager.username,
          {
            invoiceCode: invoiceCode || 'FACTURE',
            ref: prod.ref,
            delta,
            previousQty: info.stockQty,
            nextQty,
            unitLabel: info.unitLabel,
          },
          getRequestIp(req)
        );

        if (nextQty <= info.alertThreshold && delta < 0) {
          triggeredAlerts.push({
            id: prod.id,
            ref: prod.ref,
            name: prod.name,
            stockKind: kind,
            stockQty: nextQty,
            alertThreshold: info.alertThreshold,
            unitLabel: info.unitLabel,
          });
        }
      }

      const updatedProducts = await findP2mProductsLight();
      return NextResponse.json({ products: updatedProducts, triggeredAlerts });
    }

    return NextResponse.json({ error: 'Action stock inconnue.' }, { status: 400 });
  } catch (err: any) {
    console.error('P2M stock POST error:', err);
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la mise à jour du stock P2M.' },
      { status: 500 }
    );
  }
}
