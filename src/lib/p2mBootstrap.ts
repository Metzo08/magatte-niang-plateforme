import prisma from '@/lib/db';
import { ensureEntityManagerAccount } from '@/lib/entityAuth';
import { ensureNeonTablesExist } from '@/lib/ensureNeonSchema';
import {
  defaultAlertThreshold,
  defaultInitialStock,
  inferP2mStockKind,
} from '@/lib/p2mStock';
import { PRODUCTS_P2M } from '@/data/initialData';

let p2mSeedPromise: Promise<void> | null = null;
let p2mSeedDone = false;

export async function ensureP2mSeeded(): Promise<void> {
  if (p2mSeedDone) return;
  if (!p2mSeedPromise) {
    p2mSeedPromise = runP2mSeed().finally(() => {
      p2mSeedPromise = null;
    });
  }
  return p2mSeedPromise;
}

async function runP2mSeed(): Promise<void> {
  await ensureNeonTablesExist();
  await ensureEntityManagerAccount('p2m');

  const [existingCount, catalogAuditCount] = await Promise.all([
    prisma.product.count(),
    prisma.p2mAuditLog.count({
      where: {
        action: {
          in: ['CATALOG_SEEDED', 'PRODUCT_CREATED', 'PRODUCT_UPDATED', 'PRODUCT_DELETE'],
        },
      },
    }),
  ]);

  // Seed initial exécuté UNE SEULE FOIS : toute suppression ou modification reste définitive
  if (existingCount === 0 && catalogAuditCount === 0) {
    for (const prod of PRODUCTS_P2M) {
      const stockKind = inferP2mStockKind({
        category: prod.category,
        subCategory: prod.subCategory,
        name: prod.name,
        unit: prod.unit,
      });
      const stockQty = defaultInitialStock(stockKind);
      const alertThreshold = defaultAlertThreshold(stockKind);

      await prisma.product.upsert({
        where: { ref: prod.ref },
        create: {
          id: prod.id,
          ref: prod.ref,
          name: prod.name,
          category: prod.category,
          subCategory: prod.subCategory,
          brand: prod.brand,
          dimensions: prod.dimensions,
          material: prod.material,
          finish: prod.finish,
          color: prod.color,
          usage: prod.usage,
          unit: prod.unit,
          packaging: prod.packaging,
          origin: prod.origin,
          indicativePriceFCFA: prod.indicativePriceFCFA,
          isPriceVisible: prod.isPriceVisible,
          availability: prod.availability,
          leadTime: prod.leadTime,
          images: prod.images as any,
          specs: {
            ...(prod.specs || {}),
            stockKind,
            stockQty,
            alertThreshold,
          } as any,
          documents: (prod.documents ?? null) as any,
        },
        update: {},
      });
    }

    await recordP2mAudit('CATALOG_SEEDED', 'Système', { count: PRODUCTS_P2M.length });
  }

  const clientCount = await prisma.p2mClient.count();
  if (clientCount === 0) {
    await prisma.p2mClient.create({
      data: {
        id: 'p2m-cli-0001',
        code: 'CLI-P2M-0001',
        identifier: 'NINEA-008341219-1B2',
        fullName: 'Architecte Conseil · Résidence Almadies',
        company: 'Cabinet Horizon Architecture',
        phone: '+221 77 620 45 10',
        email: 'achats@horizon-archi.sn',
        address: 'Route des Almadies, Dakar',
        city: 'Dakar',
        notes: 'Commandes régulières grès cérame 60×120 & sanitaires ESTA.',
      },
    });
  }

  p2mSeedDone = true;
}

export async function recordP2mAudit(
  action: string,
  actor: string,
  details?: Record<string, unknown>,
  ipAddress?: string
): Promise<void> {
  try {
    await prisma.p2mAuditLog.create({
      data: {
        id: `p2m-audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        action,
        actor,
        details: (details ?? {}) as any,
        ipAddress: ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error('P2M audit error:', err);
  }
}
