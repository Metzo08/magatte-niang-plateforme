import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';

function toEpochVersion(updatedAt?: Date | string | null): number {
  return updatedAt ? Math.floor(new Date(updatedAt).getTime() / 1000) || 1 : 1;
}

export function sanitizeLogistikImage<
  T extends { id: string; updatedAt?: Date | string | null; imageUrl?: string | null },
>(item: T): T {
  if (typeof item.imageUrl === 'string' && item.imageUrl.startsWith('data:image/')) {
    return {
      ...item,
      imageUrl: `/api/sbs-logistik/equipment/${encodeURIComponent(item.id)}/image?v=${toEpochVersion(item.updatedAt)}`,
    };
  }
  return item;
}

export function sanitizeSbsProductImage<
  T extends { id: string; updatedAt?: Date | string | null; imageUrl?: string | null },
>(item: T): T {
  if (typeof item.imageUrl === 'string' && item.imageUrl.startsWith('data:image/')) {
    return {
      ...item,
      imageUrl: `/api/sbs-industrie/products/${encodeURIComponent(item.id)}/image?v=${toEpochVersion(item.updatedAt)}`,
    };
  }
  return item;
}

export async function findLogistikEquipmentLight(
  where?: Prisma.LogistikEquipmentWhereInput
) {
  const rows = await prisma.logistikEquipment.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    select: {
      id: true,
      code: true,
      title: true,
      category: true,
      brand: true,
      description: true,
      specs: true,
      usage: true,
      pageNumber: true,
      dailyRateFCFA: true,
      isPriceVisible: true,
      availability: true,
      isPublished: true,
      sortOrder: true,
      updatedBy: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);
  const imgRows = await prisma.$queryRaw<Array<{ id: string; imageUrl: string | null }>>`
    SELECT
      "id",
      CASE
        WHEN "imageUrl" LIKE 'data:image/%'
          THEN '/api/sbs-logistik/equipment/' || "id" || '/image?v=' || FLOOR(EXTRACT(EPOCH FROM "updatedAt"))::bigint::text
        ELSE "imageUrl"
      END AS "imageUrl"
    FROM "LogistikEquipment"
    WHERE "id" IN (${Prisma.join(ids)})
  `;

  const imgMap = new Map(imgRows.map((r) => [r.id, r.imageUrl ?? '']));
  return rows.map((row) => ({
    ...row,
    imageUrl: imgMap.get(row.id) ?? '',
  }));
}

export async function findSbsProductsLight() {
  const rows = await prisma.sbsProduct.findMany({
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      code: true,
      family: true,
      name: true,
      dimensions: true,
      lengthCm: true,
      widthCm: true,
      heightCm: true,
      unit: true,
      sellingPriceFCFA: true,
      priceMaxFCFA: true,
      isPriceVisible: true,
      isPublished: true,
      availability: true,
      isRental: true,
      description: true,
      hasFormulation: true,
      isSolidBlock: true,
      gravier38Brouettes: true,
      gravier03Brouettes: true,
      sableBrouettes: true,
      eauLitres: true,
      rendementPerSac: true,
      volumeExtLitres: true,
      stockOpening: true,
      sortOrder: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);
  const imgRows = await prisma.$queryRaw<Array<{ id: string; imageUrl: string | null }>>`
    SELECT
      "id",
      CASE
        WHEN "imageUrl" LIKE 'data:image/%'
          THEN '/api/sbs-industrie/products/' || "id" || '/image?v=' || FLOOR(EXTRACT(EPOCH FROM "updatedAt"))::bigint::text
        ELSE "imageUrl"
      END AS "imageUrl"
    FROM "SbsProduct"
    WHERE "id" IN (${Prisma.join(ids)})
  `;

  const imgMap = new Map(imgRows.map((r) => [r.id, r.imageUrl ?? null]));
  return rows.map((row) => ({
    ...row,
    imageUrl: imgMap.get(row.id) ?? null,
  }));
}
