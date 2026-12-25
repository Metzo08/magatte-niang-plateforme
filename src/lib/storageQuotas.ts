/**
 * Répartition officielle du stockage Cloud R2 (5 To = 5 120 Go)
 * de l'Écosystème Magatte Niang :
 * - SERMA BTP : 2 To (2 048 Go) pour les maquettes 3D/BIM, plans CAO/DWG/IFC et notes de calcul
 * - 3 To restants (3 072 Go) répartis entre les autres entités du groupe
 */

export interface EntityStorageQuota {
  entityId: string;
  label: string;
  quotaGB: number;
  quotaLabel: string;
  sharePct: number;
  purpose: string;
}

export const ECOSYSTEM_TOTAL_STORAGE_GB = 5120; // 5 To exacts

export const ENTITY_STORAGE_QUOTAS: Record<string, EntityStorageQuota> = {
  'serma-btp': {
    entityId: 'serma-btp',
    label: 'SERMA BTP',
    quotaGB: 2048,
    quotaLabel: '2 To (2 048 Go)',
    sharePct: 40,
    purpose: 'Maquettes 3D/BIM, plans DWG/IFC, notes de calcul Eurocodes et archives chantiers',
  },
  'sbs-group': {
    entityId: 'sbs-group',
    label: 'SB-S GROUP',
    quotaGB: 800,
    quotaLabel: '800 Go',
    sharePct: 15.6,
    purpose: 'Archivage DAO, devis, offres techniques et financières (PDF, Word, Excel), marchés BTP',
  },
  'sbs-industries': {
    entityId: 'sbs-industries',
    label: 'SB-S INDUSTRIE',
    quotaGB: 600,
    quotaLabel: '600 Go',
    sharePct: 11.7,
    purpose: 'Factures, bons de sortie, stocks briques/hourdis/pavés, fiches qualité et BPE',
  },
  'sbs-labo': {
    entityId: 'sbs-labo',
    label: 'SB-S LABO',
    quotaGB: 500,
    quotaLabel: '500 Go',
    sharePct: 9.8,
    purpose: 'PV géotechniques C2/A3, rapports écrasement béton, photos carottages',
  },
  'sbs-logistik': {
    entityId: 'sbs-logistik',
    label: 'SB-S LOGISTIK',
    quotaGB: 450,
    quotaLabel: '450 Go',
    sharePct: 8.8,
    purpose: 'Dossiers engins, contrats de location, factures et suivis maintenance flotte',
  },
  p2m: {
    entityId: 'p2m',
    label: 'P2M SHOWROOM',
    quotaGB: 422,
    quotaLabel: '422 Go',
    sharePct: 8.2,
    purpose: 'Catalogue HD carreaux/sanitaires, factures, bons de sortie et suivi journalier',
  },
  pgt: {
    entityId: 'pgt',
    label: 'PGT & Direction Magatte Niang',
    quotaGB: 300,
    quotaLabel: '300 Go',
    sharePct: 5.9,
    purpose: 'Dossiers import/transit Dubaï, archives direction générale et presse',
  },
};

export function getEntityStorageQuota(entityId: string): EntityStorageQuota {
  return (
    ENTITY_STORAGE_QUOTAS[entityId] || {
      entityId,
      label: entityId.toUpperCase(),
      quotaGB: 300,
      quotaLabel: '300 Go',
      sharePct: 5.9,
      purpose: 'Stockage Cloud R2 dédié à l’entité',
    }
  );
}

/**
 * Évaluateur arithmétique sécurisé (sans eval ni Function) pour les cellules
 * du suivi journalier (ex: "=15*6000", "=120000+35000-10000", "=(10+5)*2500").
 */
export function evaluateCellFormula(raw: string): { value: number; isFormula: boolean; error?: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { value: 0, isFormula: false };

  const isFormula = trimmed.startsWith('=');
  const expr = (isFormula ? trimmed.slice(1) : trimmed)
    .replace(/\s+/g, '')
    .replace(/,/g, '.');

  if (!expr) return { value: 0, isFormula };
  if (!/^[0-9.+\-*/()]+$/.test(expr)) {
    const fallback = Number(expr);
    return Number.isFinite(fallback)
      ? { value: fallback, isFormula: false }
      : { value: 0, isFormula, error: 'Expression invalide' };
  }

  let pos = 0;
  const peek = () => expr[pos] || '';
  const consume = () => expr[pos++] || '';

  const parseNumber = (): number => {
    let start = pos;
    if (peek() === '+' || peek() === '-') consume();
    while (/[0-9.]/.test(peek())) consume();
    const n = Number(expr.slice(start, pos));
    if (!Number.isFinite(n)) throw new Error('NaN');
    return n;
  };

  const parseFactor = (): number => {
    if (peek() === '(') {
      consume();
      const val = parseExpr();
      if (peek() === ')') consume();
      return val;
    }
    if (peek() === '-') {
      consume();
      return -parseFactor();
    }
    if (peek() === '+') {
      consume();
      return parseFactor();
    }
    return parseNumber();
  };

  const parseTerm = (): number => {
    let left = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseFactor();
      if (op === '*') left *= right;
      else left = right === 0 ? 0 : left / right;
    }
    return left;
  };

  const parseExpr = (): number => {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (op === '+') left += right;
      else left -= right;
    }
    return left;
  };

  try {
    const val = parseExpr();
    if (!Number.isFinite(val)) return { value: 0, isFormula, error: 'Calcul invalide' };
    return { value: Math.round(val * 100) / 100, isFormula };
  } catch {
    return { value: 0, isFormula, error: 'Formule invalide' };
  }
}
