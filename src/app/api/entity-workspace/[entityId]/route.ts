import { NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getAuthenticatedEntityManager, ManagedEntityId } from '@/lib/entityAuth';
import { getAuthenticatedSbsManager } from '@/lib/sbsAuth';
import { archiveToEntityGed, GedArchiveKind } from '@/lib/gedAutoArchive';

export const dynamic = 'force-dynamic';

export type AllEntityId =
  | 'serma-btp'
  | 'sbs-group'
  | 'sbs-labo'
  | 'sbs-industries'
  | 'sbs-logistik'
  | 'p2m'
  | 'pgt';

const ALL_ENTITIES: AllEntityId[] = [
  'serma-btp',
  'sbs-group',
  'sbs-labo',
  'sbs-industries',
  'sbs-logistik',
  'p2m',
  'pgt',
];

const RECORD_TYPES = ['client', 'photo', 'quote', 'invoice', 'cost_item', 'expense', 'record'] as const;
export type WorkspaceRecordType = (typeof RECORD_TYPES)[number];

export interface WorkspaceRecordRow {
  id: string;
  entityId: AllEntityId;
  recordType: WorkspaceRecordType;
  title: string;
  code: string;
  status: string;
  data: Record<string, any>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

function resolveEntity(raw: string): AllEntityId | null {
  return ALL_ENTITIES.includes(raw as AllEntityId) ? (raw as AllEntityId) : null;
}

async function authenticateForEntity(entityId: AllEntityId): Promise<{
  username: string;
  displayName: string;
  role: string;
} | null> {
  if (entityId === 'sbs-industries') {
    const sbsMgr = await getAuthenticatedSbsManager();
    if (sbsMgr) {
      return {
        username: sbsMgr.username,
        displayName: sbsMgr.displayName || 'Gestionnaire SB-S Industries',
        role: sbsMgr.role || 'SBS_MANAGER',
      };
    }
    // Also allow Magatte Niang Super Admin session if active
    const superMgr = await getAuthenticatedEntityManager('p2m');
    if (superMgr && superMgr.username === 'magatte-niang') {
      return {
        username: superMgr.username,
        displayName: superMgr.displayName,
        role: 'SUPER_ADMIN',
      };
    }
    return null;
  }

  const mgr = await getAuthenticatedEntityManager(entityId as ManagedEntityId);
  if (!mgr) return null;
  return {
    username: mgr.username,
    displayName: mgr.displayName || mgr.username,
    role: mgr.role,
  };
}

let tableEnsured = false;

async function ensureEntityWorkspaceTable(): Promise<void> {
  if (tableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "EntityWorkspaceRecord" (
      "id" TEXT PRIMARY KEY,
      "entityId" TEXT NOT NULL,
      "recordType" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "code" TEXT NOT NULL DEFAULT '',
      "status" TEXT NOT NULL DEFAULT 'Actif',
      "data" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "createdBy" TEXT NOT NULL DEFAULT '',
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "EntityWorkspaceRecord_entity_type_idx"
      ON "EntityWorkspaceRecord" ("entityId", "recordType", "createdAt" DESC);
  `);
  tableEnsured = true;
}

// Local /tmp fallback ONLY when DATABASE_URL is unreachable (e.g. offline local dev)
const TMP_FALLBACK = path.join(
  process.env.TMPDIR || process.env.TEMP || '/tmp',
  'magatte-niang-entity-workspace-v1.json'
);
const g = globalThis as unknown as { __mnWorkspaceFallback?: WorkspaceRecordRow[] };

function loadFallback(): WorkspaceRecordRow[] {
  if (g.__mnWorkspaceFallback) return g.__mnWorkspaceFallback;
  try {
    if (fs.existsSync(TMP_FALLBACK)) {
      const parsed = JSON.parse(fs.readFileSync(TMP_FALLBACK, 'utf8'));
      if (Array.isArray(parsed)) {
        g.__mnWorkspaceFallback = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  g.__mnWorkspaceFallback = [];
  return g.__mnWorkspaceFallback;
}

function saveFallback(rows: WorkspaceRecordRow[]): void {
  g.__mnWorkspaceFallback = rows;
  try {
    fs.writeFileSync(TMP_FALLBACK, JSON.stringify(rows), 'utf8');
  } catch {
    // ignore
  }
}

const createSchema = z.object({
  recordType: z.enum(RECORD_TYPES),
  title: z.string().trim().min(1, 'Titre ou nom requis.').max(250),
  code: z.string().trim().max(80).optional().default(''),
  status: z.string().trim().max(60).optional().default('Actif'),
  data: z.record(z.string(), z.any()).optional().default({}),
});

const updateSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(250).optional(),
  code: z.string().trim().max(80).optional(),
  status: z.string().trim().max(60).optional(),
  data: z.record(z.string(), z.any()).optional(),
});

function prefixFor(entityId: AllEntityId, recordType: WorkspaceRecordType): string {
  const ent = entityId.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 4);
  const yr = new Date().getFullYear();
  if (recordType === 'client') return `CLI-${ent}`;
  if (recordType === 'photo') return `IMG-${ent}`;
  if (recordType === 'quote') return `DEV-${ent}-${yr}`;
  if (recordType === 'invoice') return `FAC-${ent}-${yr}`;
  if (recordType === 'cost_item') return `ART-${ent}`;
  if (recordType === 'expense') return `CHG-${ent}-${yr}`;
  return `DOS-${ent}-${yr}`;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ entityId: string }> }
) {
  const { entityId: raw } = await context.params;
  const entityId = resolveEntity(raw);
  if (!entityId) return NextResponse.json({ error: 'Entité invalide.' }, { status: 404 });

  const manager = await authenticateForEntity(entityId);
  if (!manager) return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const filterType = searchParams.get('type');

  try {
    await ensureEntityWorkspaceTable();
    const rows = filterType && RECORD_TYPES.includes(filterType as WorkspaceRecordType)
      ? await prisma.$queryRawUnsafe<WorkspaceRecordRow[]>(
          `SELECT "id", "entityId", "recordType", "title", "code", "status", "data", "createdBy", "createdAt", "updatedAt"
           FROM "EntityWorkspaceRecord"
           WHERE "entityId" = $1 AND "recordType" = $2
           ORDER BY "createdAt" DESC
           LIMIT 300`,
          entityId,
          filterType
        )
      : await prisma.$queryRawUnsafe<WorkspaceRecordRow[]>(
          `SELECT "id", "entityId", "recordType", "title", "code", "status", "data", "createdBy", "createdAt", "updatedAt"
           FROM "EntityWorkspaceRecord"
           WHERE "entityId" = $1
           ORDER BY "createdAt" DESC
           LIMIT 500`,
          entityId
        );

    return NextResponse.json({
      entityId,
      manager,
      items: rows,
      persisted: true,
      dbOfflineMode: false,
    });
  } catch (err) {
    console.error(`[entity-workspace GET ${entityId}] fallback:`, err);
    const all = loadFallback().filter(
      (r) => r.entityId === entityId && (!filterType || r.recordType === filterType)
    );
    return NextResponse.json({
      entityId,
      manager,
      items: all,
      persisted: false,
      dbOfflineMode: true,
    });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ entityId: string }> }
) {
  const { entityId: raw } = await context.params;
  const entityId = resolveEntity(raw);
  if (!entityId) return NextResponse.json({ error: 'Entité invalide.' }, { status: 404 });

  const manager = await authenticateForEntity(entityId);
  if (!manager) return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Données invalides.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const id = `${entityId}-${d.recordType}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const code =
      d.code && d.code.trim()
        ? d.code.trim()
        : `${prefixFor(entityId, d.recordType)}-${String(Date.now()).slice(-4)}`;
    const nowIso = new Date().toISOString();

    try {
      await ensureEntityWorkspaceTable();
      const inserted = await prisma.$queryRawUnsafe<WorkspaceRecordRow[]>(
        `INSERT INTO "EntityWorkspaceRecord" ("id", "entityId", "recordType", "title", "code", "status", "data", "createdBy", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, NOW(), NOW())
         RETURNING "id", "entityId", "recordType", "title", "code", "status", "data", "createdBy", "createdAt", "updatedAt"`,
        id,
        entityId,
        d.recordType,
        d.title,
        code,
        d.status,
        JSON.stringify(d.data || {}),
        manager.displayName
      );
      const kindMap: Record<WorkspaceRecordType, GedArchiveKind> = {
        quote: 'quote',
        invoice: 'invoice',
        client: 'lead',
        expense: 'invoice',
        cost_item: 'technical',
        photo: 'technical',
        record: 'general',
      };
      const dataObj = (d.data || {}) as Record<string, any>;
      const fields: Array<[string, string]> = [
        ['Code', code],
        ['Type', d.recordType],
        ['Statut', d.status],
        ['Créé par', manager.displayName],
      ];
      if (dataObj.clientName) fields.push(['Client', String(dataObj.clientName)]);
      if (dataObj.clientPhone) fields.push(['Téléphone', String(dataObj.clientPhone)]);
      if (dataObj.totalTTC != null) fields.push(['Total TTC', `${Math.round(Number(dataObj.totalTTC)).toLocaleString('fr-FR')} FCFA`]);
      if (dataObj.amountFCFA != null) fields.push(['Montant', `${Math.round(Number(dataObj.amountFCFA)).toLocaleString('fr-FR')} FCFA`]);
      if (dataObj.notes) fields.push(['Notes', String(dataObj.notes)]);

      await archiveToEntityGed({
        entityId,
        kind: kindMap[d.recordType] || 'general',
        reference: code,
        title: `${code} - ${d.title}`,
        category: `Back-office ${d.recordType}`,
        source: `entity-workspace/${entityId}`,
        fields,
        lines: Array.isArray(dataObj.lines)
          ? dataObj.lines.map(
              (l: any, idx: number) =>
                `${idx + 1}. ${l.description || l.name || 'Ligne'} | Qte: ${l.qty || 1} ${l.unit || ''} | PU: ${Math.round(Number(l.unitPrice || 0)).toLocaleString('fr-FR')} FCFA`
            )
          : [],
      });

      return NextResponse.json({ item: inserted[0], persisted: true }, { status: 201 });
    } catch (dbErr) {
      console.error(`[entity-workspace POST ${entityId}] fallback:`, dbErr);
      const item: WorkspaceRecordRow = {
        id,
        entityId,
        recordType: d.recordType,
        title: d.title,
        code,
        status: d.status,
        data: d.data || {},
        createdBy: manager.displayName,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const rows = loadFallback();
      rows.unshift(item);
      saveFallback(rows);
      return NextResponse.json({ item, persisted: false, dbOfflineMode: true }, { status: 201 });
    }
  } catch {
    return NextResponse.json({ error: 'Requête JSON invalide.' }, { status: 400 });
  }
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ entityId: string }> }
) {
  const { entityId: raw } = await context.params;
  const entityId = resolveEntity(raw);
  if (!entityId) return NextResponse.json({ error: 'Entité invalide.' }, { status: 404 });

  const manager = await authenticateForEntity(entityId);
  if (!manager) return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Données de mise à jour invalides.' }, { status: 400 });
    }
    const d = parsed.data;

    try {
      await ensureEntityWorkspaceTable();
      const existing = await prisma.$queryRawUnsafe<WorkspaceRecordRow[]>(
        `SELECT "id", "entityId", "recordType", "title", "code", "status", "data", "createdBy", "createdAt", "updatedAt"
         FROM "EntityWorkspaceRecord"
         WHERE "id" = $1 AND "entityId" = $2`,
        d.id,
        entityId
      );
      if (!existing.length) {
        return NextResponse.json({ error: 'Élément introuvable.' }, { status: 404 });
      }
      const prev = existing[0];
      const nextTitle = d.title ?? prev.title;
      const nextCode = d.code ?? prev.code;
      const nextStatus = d.status ?? prev.status;
      const nextData = d.data ? { ...(prev.data || {}), ...d.data } : prev.data || {};

      const updated = await prisma.$queryRawUnsafe<WorkspaceRecordRow[]>(
        `UPDATE "EntityWorkspaceRecord"
         SET "title" = $1, "code" = $2, "status" = $3, "data" = $4::jsonb, "updatedAt" = NOW()
         WHERE "id" = $5 AND "entityId" = $6
         RETURNING "id", "entityId", "recordType", "title", "code", "status", "data", "createdBy", "createdAt", "updatedAt"`,
        nextTitle,
        nextCode,
        nextStatus,
        JSON.stringify(nextData),
        d.id,
        entityId
      );
      return NextResponse.json({ item: updated[0], persisted: true });
    } catch (dbErr) {
      console.error(`[entity-workspace PUT ${entityId}] fallback:`, dbErr);
      const rows = loadFallback();
      const idx = rows.findIndex((r) => r.id === d.id && r.entityId === entityId);
      if (idx === -1) return NextResponse.json({ error: 'Élément introuvable.' }, { status: 404 });
      rows[idx] = {
        ...rows[idx],
        title: d.title ?? rows[idx].title,
        code: d.code ?? rows[idx].code,
        status: d.status ?? rows[idx].status,
        data: d.data ? { ...(rows[idx].data || {}), ...d.data } : rows[idx].data,
        updatedAt: new Date().toISOString(),
      };
      saveFallback(rows);
      return NextResponse.json({ item: rows[idx], persisted: false, dbOfflineMode: true });
    }
  } catch {
    return NextResponse.json({ error: 'Requête JSON invalide.' }, { status: 400 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ entityId: string }> }
) {
  const { entityId: raw } = await context.params;
  const entityId = resolveEntity(raw);
  if (!entityId) return NextResponse.json({ error: 'Entité invalide.' }, { status: 404 });

  const manager = await authenticateForEntity(entityId);
  if (!manager) return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  let id = searchParams.get('id') || '';
  if (!id) {
    try {
      const body = await req.json();
      id = body?.id || '';
    } catch {
      // ignore
    }
  }
  if (!id) return NextResponse.json({ error: 'ID requis.' }, { status: 400 });

  try {
    await ensureEntityWorkspaceTable();
    await prisma.$executeRawUnsafe(
      `DELETE FROM "EntityWorkspaceRecord" WHERE "id" = $1 AND "entityId" = $2`,
      id,
      entityId
    );
    return NextResponse.json({ ok: true, id, persisted: true });
  } catch (dbErr) {
    console.error(`[entity-workspace DELETE ${entityId}] fallback:`, dbErr);
    const rows = loadFallback();
    const next = rows.filter((r) => !(r.id === id && r.entityId === entityId));
    saveFallback(next);
    return NextResponse.json({ ok: true, id, persisted: false, dbOfflineMode: true });
  }
}
