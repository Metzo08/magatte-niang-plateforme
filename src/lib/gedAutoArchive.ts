/**
 * Archivage automatique des données métier (devis, expressions de besoin, leads,
 * contacts, rendez-vous, essais labo, dossiers back-office) directement dans
 * l'espace GED cloisonné de chaque entité (PostgreSQL + Hetzner Storage Box).
 */

export type CanonicalGedEntityId =
  | 'serma-btp'
  | 'sbs-group'
  | 'pgt'
  | 'sbs-labo'
  | 'p2m'
  | 'sbs-industries'
  | 'sbs-logistik';

export type GedArchiveKind =
  | 'quote'
  | 'need'
  | 'invoice'
  | 'contract'
  | 'lead'
  | 'contact'
  | 'appointment'
  | 'lab-test'
  | 'technical'
  | 'general';

const ENTITY_LABELS: Record<CanonicalGedEntityId, string> = {
  'serma-btp': 'SERMA BTP',
  'sbs-group': 'SB-S GROUP',
  pgt: 'PGT & Direction Magatte Niang',
  'sbs-labo': 'SB-S LABO',
  p2m: 'P2M SHOWROOM',
  'sbs-industries': 'SB-S INDUSTRIE',
  'sbs-logistik': 'SB-S LOGISTIK',
};

export function normalizeGedEntityId(raw?: string | null): CanonicalGedEntityId {
  const v = String(raw || '')
    .trim()
    .toLowerCase();
  if (v.includes('serma')) return 'serma-btp';
  if (v.includes('labo')) return 'sbs-labo';
  if (v.includes('logistik') || v.includes('logistique')) return 'sbs-logistik';
  if (v.includes('industr') || v === 'sbs-industrie') return 'sbs-industries';
  if (v.includes('p2m') || v.includes('showroom')) return 'p2m';
  if (v.includes('group') || v === 'sbs') return 'sbs-group';
  if (v.includes('pgt') || v.includes('direction') || v.includes('magatte')) return 'pgt';
  return 'pgt';
}

export function resolveEntityFolder(entityId: CanonicalGedEntityId, kind: GedArchiveKind): string {
  const map: Record<CanonicalGedEntityId, Record<GedArchiveKind, string>> = {
    'serma-btp': {
      quote: '01_Devis_DAO',
      need: '01_Devis_DAO',
      technical: '02_Notes_de_Calcul_Plans',
      contract: '03_Contrats_Marches',
      invoice: '04_Factures_SYSCOHADA',
      lead: '05_Demandes_Clients_Leads',
      contact: '05_Demandes_Clients_Leads',
      appointment: '05_Demandes_Clients_Leads',
      'lab-test': '02_Notes_de_Calcul_Plans',
      general: '07_Archives_Direction',
    },
    'sbs-group': {
      quote: '02_Devis_Propositions',
      need: '02_Devis_Propositions',
      technical: '01_DAO_Offres_Techniques',
      contract: '03_Contrats_Marches',
      invoice: '04_Factures_Comptabilite',
      lead: '05_Demandes_Clients_Leads',
      contact: '05_Demandes_Clients_Leads',
      appointment: '05_Demandes_Clients_Leads',
      'lab-test': '01_DAO_Offres_Techniques',
      general: '07_Archives_Direction',
    },
    pgt: {
      quote: '02_Devis_Commandes',
      need: '01_Sourcing_Import_Export',
      technical: '01_Sourcing_Import_Export',
      contract: '04_Contrats_Fournisseurs',
      invoice: '03_Factures_Transit_Douane',
      lead: '05_Demandes_Clients_Leads',
      contact: '05_Demandes_Clients_Leads',
      appointment: '05_Demandes_Clients_Leads',
      'lab-test': '06_Gouvernance_Direction',
      general: '07_Archives_Direction',
    },
    'sbs-labo': {
      quote: '02_Devis_Demandes_Essais',
      need: '02_Devis_Demandes_Essais',
      'lab-test': '01_PV_Essais_Geotechniques',
      technical: '03_Rapports_Sondages_Carottages',
      contract: '06_Certifications_LNR_BTP',
      invoice: '04_Factures_SYSCOHADA',
      lead: '05_Demandes_Clients_Leads',
      contact: '05_Demandes_Clients_Leads',
      appointment: '05_Demandes_Clients_Leads',
      general: '07_Archives_Laboratoire',
    },
    p2m: {
      quote: '01_Devis_Pro_Forma',
      need: '02_Expressions_de_Besoin',
      invoice: '03_Factures_Bons_de_Sortie',
      contract: '03_Factures_Bons_de_Sortie',
      technical: '04_Catalogue_Stocks_P2M',
      lead: '05_Demandes_Clients_Leads',
      contact: '05_Demandes_Clients_Leads',
      appointment: '05_Demandes_Clients_Leads',
      'lab-test': '04_Catalogue_Stocks_P2M',
      general: '07_Archives_Showroom',
    },
    'sbs-industries': {
      quote: '01_Devis_Commandes_BPE',
      need: '01_Devis_Commandes_BPE',
      invoice: '02_Factures_Bons_de_Sortie',
      contract: '02_Factures_Bons_de_Sortie',
      technical: '03_Production_Stocks_Usine',
      'lab-test': '04_Controles_Qualite_Beton',
      lead: '05_Demandes_Clients_Leads',
      contact: '05_Demandes_Clients_Leads',
      appointment: '05_Demandes_Clients_Leads',
      general: '07_Archives_Usine',
    },
    'sbs-logistik': {
      quote: '01_Devis_Locations_Engins',
      need: '02_Expressions_de_Besoin',
      invoice: '03_Contrats_Factures_SAV',
      contract: '03_Contrats_Factures_SAV',
      technical: '04_Flotte_Maintenance_GPS',
      lead: '05_Demandes_Clients_Leads',
      contact: '05_Demandes_Clients_Leads',
      appointment: '05_Demandes_Clients_Leads',
      'lab-test': '04_Flotte_Maintenance_GPS',
      general: '07_Archives_Logistik',
    },
  };
  return map[entityId][kind] || '07_Archives_Direction';
}

function toAsciiSafe(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pdfEscape(str: string): string {
  return toAsciiSafe(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text: string, maxLen = 84): string[] {
  const clean = toAsciiSafe(text);
  if (clean.length <= maxLen) return [clean];
  const words = clean.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxLen) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Génère un fichier PDF 1.4 réel, propre et ouvrable sur ordinateur & Android.
 */
export function buildGedSummaryPdf(params: {
  entityLabel: string;
  docTitle: string;
  reference: string;
  category: string;
  fields: Array<[string, string]>;
  lines?: string[];
  footerNote?: string;
}): Buffer {
  const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const ops: string[] = [];

  // Bandeau supérieur bleu nuit exécutif (#0B1626)
  ops.push('0.043 0.086 0.149 rg 0 760 595 82 re f');
  // Barre d'accent orange Magatte Niang (#F97316)
  ops.push('0.976 0.451 0.086 rg 0 755 595 5 re f');

  // Titre dans le bandeau
  ops.push('1 1 1 rg');
  ops.push(`BT /F2 15 Tf 40 808 Td (ECOSYSTEME MAGATTE NIANG - ${pdfEscape(params.entityLabel)}) Tj ET`);
  ops.push('0.75 0.85 0.92 rg');
  ops.push(`BT /F1 10 Tf 40 786 Td (${pdfEscape(params.category)} | Ref: ${pdfEscape(params.reference)} | ${pdfEscape(nowStr)}) Tj ET`);

  let y = 724;
  ops.push('0.06 0.09 0.16 rg');
  for (const l of wrapLine(params.docTitle, 64)) {
    ops.push(`BT /F2 14 Tf 40 ${y} Td (${pdfEscape(l)}) Tj ET`);
    y -= 20;
  }

  // Ligne de séparation
  ops.push('0.85 0.88 0.92 RG 1 w 40 ' + (y + 4) + ' m 555 ' + (y + 4) + ' l S');
  y -= 18;

  // Champs structurés
  for (const [label, val] of params.fields) {
    if (!val || !String(val).trim()) continue;
    const wrapped = wrapLine(`${label} : ${val}`, 86);
    for (let i = 0; i < wrapped.length; i++) {
      if (y < 75) break;
      const font = i === 0 ? '/F2' : '/F1';
      ops.push('0.12 0.16 0.24 rg');
      ops.push(`BT ${font} 10.5 Tf 40 ${y} Td (${pdfEscape(wrapped[i])}) Tj ET`);
      y -= 16;
    }
  }

  if (params.lines && params.lines.length > 0 && y > 110) {
    y -= 10;
    ops.push('0.85 0.88 0.92 RG 0.8 w 40 ' + (y + 8) + ' m 555 ' + (y + 8) + ' l S');
    ops.push('0.04 0.45 0.32 rg');
    ops.push(`BT /F2 11 Tf 40 ${y - 8} Td (DETAILS / LIGNES) Tj ET`);
    y -= 26;
    ops.push('0.12 0.16 0.24 rg');
    for (const rawLine of params.lines) {
      for (const wl of wrapLine(rawLine, 88)) {
        if (y < 75) break;
        ops.push(`BT /F1 9.8 Tf 44 ${y} Td (${pdfEscape(wl)}) Tj ET`);
        y -= 14.5;
      }
    }
  }

  // Pied de page officiel
  ops.push('0.88 0.90 0.93 RG 0.8 w 40 52 m 555 52 l S');
  ops.push('0.40 0.46 0.55 rg');
  const foot = params.footerNote || 'Archive officielle GED Ecosysteme Magatte Niang - Stockage cloisonne par entite';
  ops.push(`BT /F1 8.5 Tf 40 36 Td (${pdfEscape(foot)}) Tj ET`);

  const streamContent = ops.join('\n');
  const streamLen = Buffer.byteLength(streamContent, 'latin1');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

export async function archiveToEntityGed(params: {
  entityId?: string | null;
  kind: GedArchiveKind;
  reference: string;
  title: string;
  category: string;
  description?: string;
  source: string;
  fields: Array<[string, string]>;
  lines?: string[];
}): Promise<{ ok: boolean; entityId: CanonicalGedEntityId; folderName: string }> {
  const canonicalEntity = normalizeGedEntityId(params.entityId);
  const folderName = resolveEntityFolder(canonicalEntity, params.kind);
  const apiUrl = (process.env.NEXT_PUBLIC_GED_API_URL || 'https://ged-api.magatteniang-expert.sn').replace(/\/+$/, '');
  const secret = process.env.GED_INGEST_SECRET || '';

  if (!secret) {
    return { ok: false, entityId: canonicalEntity, folderName };
  }

  try {
    const pdfBuffer = buildGedSummaryPdf({
      entityLabel: ENTITY_LABELS[canonicalEntity],
      docTitle: params.title,
      reference: params.reference,
      category: params.category,
      fields: params.fields,
      lines: params.lines,
    });

    const safeRef = toAsciiSafe(params.reference).replace(/[^A-Za-z0-9._-]+/g, '_') || `DOC_${Date.now()}`;
    const fileName = `${safeRef}.pdf`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${apiUrl}/api/internal/archive`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GED-INGEST-KEY': secret,
      },
      body: JSON.stringify({
        entityId: canonicalEntity,
        folderName,
        title: params.title,
        description: params.description || `Archivé automatiquement depuis ${params.source}`,
        category: params.category,
        fileName,
        contentBase64: pdfBuffer.toString('base64'),
        source: params.source,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    return { ok: res.ok, entityId: canonicalEntity, folderName };
  } catch (err) {
    console.error('[GED Auto-Archive] non-blocking warning:', err);
    return { ok: false, entityId: canonicalEntity, folderName };
  }
}
