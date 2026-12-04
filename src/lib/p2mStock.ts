export type P2mStockKind = 'carreaux_m2' | 'accessoire_piece';

export interface P2mStockInfo {
  stockKind: P2mStockKind;
  stockQty: number;
  alertThreshold: number;
  unitLabel: 'm²' | 'produits';
  isAlert: boolean;
  isOut: boolean;
}

const TILE_KEYWORDS = [
  'carreau',
  'carrelage',
  'porcelaine',
  'grès',
  'gres',
  'cérame',
  'cerame',
  'céramique',
  'ceramique',
  'faïence',
  'faience',
  'mosaïque',
  'mosaique',
  'marbre',
  'dalle',
];

const ACCESSORY_KEYWORDS = [
  'robinet',
  'mitigeur',
  'poign',
  'lavabo',
  'vasque',
  'wc',
  'chaise anglaise',
  'chaise turque',
  'baignoire',
  'receveur',
  'évier',
  'evier',
  'colonne de douche',
  'douche',
  'siphon',
  'plomberie',
  'accessoire',
  'colle',
  'joint',
  'croisillon',
  'baguette',
  'profilé',
  'profile',
  'chauffe-eau',
  'sanitaire',
];

export function inferP2mStockKind(input: {
  stockKind?: unknown;
  category?: unknown;
  subCategory?: unknown;
  name?: unknown;
  unit?: unknown;
}): P2mStockKind {
  if (input.stockKind === 'carreaux_m2') return 'carreaux_m2';
  if (input.stockKind === 'accessoire_piece') return 'accessoire_piece';

  const unit = String(input.unit || '').trim().toLowerCase();
  if (unit === 'm²' || unit === 'm2') {
    return 'carreaux_m2';
  }

  const hay = `${String(input.category || '')} ${String(input.subCategory || '')} ${String(
    input.name || ''
  )}`.toLowerCase();

  if (TILE_KEYWORDS.some((kw) => hay.includes(kw))) {
    return 'carreaux_m2';
  }
  if (ACCESSORY_KEYWORDS.some((kw) => hay.includes(kw))) {
    return 'accessoire_piece';
  }

  return 'accessoire_piece';
}

export function defaultAlertThreshold(kind: P2mStockKind): number {
  return kind === 'carreaux_m2' ? 200 : 10;
}

export function defaultInitialStock(kind: P2mStockKind): number {
  return kind === 'carreaux_m2' ? 450 : 25;
}

export function extractP2mStock(product: any): P2mStockInfo {
  const specs =
    product?.specs && typeof product.specs === 'object' ? (product.specs as Record<string, any>) : {};

  const stockKind = inferP2mStockKind({
    stockKind: specs.stockKind,
    category: product?.category,
    subCategory: product?.subCategory,
    name: product?.name,
    unit: product?.unit,
  });

  const hasQty =
    specs.stockQty !== undefined && specs.stockQty !== null && specs.stockQty !== '';
  const hasThreshold =
    specs.alertThreshold !== undefined &&
    specs.alertThreshold !== null &&
    specs.alertThreshold !== '';

  const stockQty = hasQty
    ? Math.max(0, Number(specs.stockQty) || 0)
    : defaultInitialStock(stockKind);
  const alertThreshold = hasThreshold
    ? Math.max(0, Number(specs.alertThreshold) || 0)
    : defaultAlertThreshold(stockKind);

  return {
    stockKind,
    stockQty,
    alertThreshold,
    unitLabel: stockKind === 'carreaux_m2' ? 'm²' : 'produits',
    isAlert: stockQty <= alertThreshold,
    isOut: stockQty <= 0,
  };
}

export function computeP2mAvailability(stockQty: number, alertThreshold: number): string {
  if (stockQty <= 0) return 'Rupture';
  if (stockQty <= alertThreshold) return 'Stock limité';
  return 'En stock';
}
