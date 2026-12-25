/**
 * Décision d'architecture officielle GED — Écosystème Magatte Niang
 * Infrastructure mutualisée : Hetzner Storage Box BX21 (5 To) + Hostinger VPS KVM 1 (4 Go RAM)
 * Répartition exacte entre les 7 entités :
 * - SERMA BTP : 2 To (2 048 Go · 40 %)
 * - 6 autres entités : 500 Go chacune (6 × 500 Go = 3 To · 60 %)
 * Total : 5 To mutualisés (7 espaces cloisonnés)
 */

export interface EntityStorageQuota {
  entityId: string;
  label: string;
  folderKey: string;
  quotaGB: number;
  quotaLabel: string;
  sharePct: number;
  purpose: string;
}

export const ECOSYSTEM_TOTAL_STORAGE_GB = 5000; // 5 To (2 000 Go SERMA + 6 x 500 Go)
export const STORAGE_PROVIDER_LABEL = 'Hetzner Storage Box BX21 · 5 To';

export const ENTITY_STORAGE_QUOTAS: Record<string, EntityStorageQuota> = {
  'serma-btp': {
    entityId: 'serma-btp',
    label: 'SERMA BTP',
    folderKey: 'serma-btp',
    quotaGB: 2000,
    quotaLabel: '2 To (2 000 Go)',
    sharePct: 40,
    purpose: 'Maquettes 3D/BIM, plans DWG/IFC, notes de calcul Eurocodes et archives chantiers',
  },
  'sbs-group': {
    entityId: 'sbs-group',
    label: 'SB-S GROUP',
    folderKey: 'sbs-group',
    quotaGB: 500,
    quotaLabel: '500 Go',
    sharePct: 10,
    purpose: 'Archivage DAO, devis, offres techniques et financières (PDF, Word, Excel), marchés BTP',
  },
  'sbs-industries': {
    entityId: 'sbs-industries',
    label: 'SB-S INDUSTRIE',
    folderKey: 'sbs-industries',
    quotaGB: 500,
    quotaLabel: '500 Go',
    sharePct: 10,
    purpose: 'Factures, bons de sortie, stocks briques/hourdis/pavés, fiches qualité et BPE',
  },
  'sbs-labo': {
    entityId: 'sbs-labo',
    label: 'SB-S LABO',
    folderKey: 'sbs-labo',
    quotaGB: 500,
    quotaLabel: '500 Go',
    sharePct: 10,
    purpose: 'PV géotechniques C2/A3, rapports écrasement béton, photos carottages',
  },
  'sbs-logistik': {
    entityId: 'sbs-logistik',
    label: 'SB-S LOGISTIK',
    folderKey: 'sbs-logistik',
    quotaGB: 500,
    quotaLabel: '500 Go',
    sharePct: 10,
    purpose: 'Dossiers engins, contrats de location, factures et suivis maintenance flotte',
  },
  p2m: {
    entityId: 'p2m',
    label: 'P2M SHOWROOM',
    folderKey: 'p2m',
    quotaGB: 500,
    quotaLabel: '500 Go',
    sharePct: 10,
    purpose: 'Catalogue HD carreaux/sanitaires, factures, bons de sortie et suivi journalier',
  },
  pgt: {
    entityId: 'pgt',
    label: 'PGT & Direction Magatte Niang',
    folderKey: 'pgt',
    quotaGB: 500,
    quotaLabel: '500 Go',
    sharePct: 10,
    purpose: 'Dossiers import/transit Dubaï, archives direction générale et presse',
  },
};

export function getEntityStorageQuota(entityId: string): EntityStorageQuota {
  return (
    ENTITY_STORAGE_QUOTAS[entityId] || {
      entityId,
      label: entityId.toUpperCase(),
      folderKey: entityId.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      quotaGB: 500,
      quotaLabel: '500 Go',
      sharePct: 10,
      purpose: 'Espace documentaire cloisonné sur Hetzner BX21 (5 To mutualisés)',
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
