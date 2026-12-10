import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';

/**
 * Remplace toute data-URI base64 par l'URL binaire mise en cache `/api/products/[id]/image`.
 */
export function sanitizeProductImages<T extends { id: string; updatedAt?: Date | string | null; images?: unknown }>(
  product: T
): T {
  const version = product.updatedAt
    ? Math.floor(new Date(product.updatedAt).getTime() / 1000) || 1
    : 1;
  const rawList = Array.isArray(product.images) ? product.images : [];
  const cleanImages = rawList
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item, idx) =>
      item.startsWith('data:image/')
        ? `/api/products/${encodeURIComponent(product.id)}/image?i=${idx}&v=${version}`
        : item
    );

  return {
    ...product,
    images: cleanImages,
  };
}

/**
 * Charge les produits P2M sans rapatrier les chaînes base64 depuis PostgreSQL.
 * Les images `data:image/...` sont projetées en SQL vers `/api/products/[id]/image`.
 */
export async function findP2mProductsLight(where?: Prisma.ProductWhereInput) {
  const rows = await prisma.product.findMany({
    where,
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      ref: true,
      name: true,
      category: true,
      subCategory: true,
      brand: true,
      dimensions: true,
      material: true,
      finish: true,
      color: true,
      usage: true,
      unit: true,
      packaging: true,
      origin: true,
      indicativePriceFCFA: true,
      isPriceVisible: true,
      availability: true,
      leadTime: true,
      specs: true,
      documents: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (rows.length === 0) {
    return [];
  }

  const ids = rows.map((row) => row.id);
  const imageRows = await prisma.$queryRaw<Array<{ id: string; images: unknown }>>`
    SELECT
      p."id",
      COALESCE(
        (
          SELECT json_agg(
            CASE
              WHEN elem LIKE 'data:image/%'
                THEN '/api/products/' || p."id" || '/image?i=' || (ord - 1)::text || '&v=' || FLOOR(EXTRACT(EPOCH FROM p."updatedAt"))::bigint::text
              ELSE elem
            END
            ORDER BY ord
          )
          FROM jsonb_array_elements_text(
            CASE
              WHEN jsonb_typeof(p."images") = 'array' THEN p."images"
              ELSE '[]'::jsonb
            END
          ) WITH ORDINALITY AS t(elem, ord)
        ),
        '[]'::json
      ) AS images
    FROM "Product" p
    WHERE p."id" IN (${Prisma.join(ids)})
  `;

  const imageMap = new Map<string, string[]>();
  for (const imgRow of imageRows) {
    const arr = Array.isArray(imgRow.images)
      ? imgRow.images.filter((v): v is string => typeof v === 'string')
      : [];
    imageMap.set(imgRow.id, arr);
  }

  return rows.map((row) => ({
    ...row,
    images: imageMap.get(row.id) ?? [],
  }));
}
