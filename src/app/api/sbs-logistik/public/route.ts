import { NextResponse } from 'next/server';
import { ensureLogistikSeeded } from '@/lib/logistikBootstrap';
import { getFallbackLogistikEquipment } from '@/lib/fallbackCatalogStore';
import { findLogistikEquipmentLight } from '@/lib/sbsLightMedia';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureLogistikSeeded();

    const items = await findLogistikEquipmentLight({ isPublished: true });

    const categories = Array.from(new Set(items.map((i) => i.category)));
    const brands = Array.from(new Set(items.map((i) => i.brand))).sort();

    return NextResponse.json(
      {
        items,
        categories,
        brands,
        stats: {
          total: items.length,
          disponible: items.filter((i) => i.availability === 'Disponible').length,
          enLocation: items.filter((i) => i.availability === 'En location').length,
          enMaintenance: items.filter((i) => i.availability === 'En maintenance').length,
        },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=300',
        },
      }
    );
  } catch (err) {
    console.error('SBS Logistik public GET fallback (DB unavailable):', err);
  }

  // Fallback résilient uniquement si la base est indisponible
  const fallbackItems = getFallbackLogistikEquipment().filter((i) => i.isPublished !== false);

  const categories = Array.from(new Set(fallbackItems.map((i) => i.category)));
  const brands = Array.from(new Set(fallbackItems.map((i) => i.brand))).sort();

  return NextResponse.json({
    items: fallbackItems,
    categories,
    brands,
    stats: {
      total: fallbackItems.length,
      disponible: fallbackItems.length,
      enLocation: 0,
      enMaintenance: 0,
    },
  });
}
