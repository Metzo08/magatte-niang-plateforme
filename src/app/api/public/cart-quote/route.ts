import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import prisma from '@/lib/db';
import { archiveToEntityGed } from '@/lib/gedAutoArchive';

export const dynamic = 'force-dynamic';

const lineSchema = z.object({
  ref: z.string().trim().max(80).optional().default(''),
  description: z.string().trim().min(1).max(240),
  qty: z.number().positive(),
  unit: z.string().trim().max(40).optional().default('u'),
  unitPrice: z.number().min(0).default(0),
});

const cartQuoteSchema = z.object({
  entityId: z.enum(['p2m', 'sbs-industries', 'sbs-logistik']),
  clientName: z.string().trim().min(2, 'Nom du client requis.').max(140),
  company: z.string().trim().max(160).optional().default(''),
  phone: z.string().trim().min(6, 'Numéro de téléphone requis.').max(50),
  email: z.string().trim().max(140).optional().default(''),
  deliveryLocation: z.string().trim().max(200).optional().default('Dakar'),
  notes: z.string().trim().max(2000).optional().default(''),
  applyTva: z.boolean().optional().default(true),
  lines: z.array(lineSchema).min(1, 'Au moins un article est requis.'),
});

function codePrefixFor(entityId: 'p2m' | 'sbs-industries' | 'sbs-logistik'): string {
  const yr = new Date().getFullYear();
  if (entityId === 'p2m') return `DEV-P2M-${yr}`;
  if (entityId === 'sbs-industries') return `DEV-SBSI-${yr}`;
  return `DEV-SBSL-${yr}`;
}

let workspaceTableEnsured = false;

async function ensureWorkspaceTable(): Promise<void> {
  if (workspaceTableEnsured) return;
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
  workspaceTableEnsured = true;
}

/**
 * Endpoint public d'enregistrement d'un Devis Pro Forma depuis /panier.
 * Enregistre dans EntityWorkspaceRecord (recordType = 'quote', strictement separe des factures)
 * sans jamais exposer ni accepter de donnees internes confidentielles (prix de revient, marges).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = cartQuoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Données de devis invalides.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const cleanLines = d.lines.map((l) => ({
      ref: l.ref || '',
      description: l.description,
      qty: Number(l.qty) || 1,
      unit: l.unit || 'u',
      unitCostFCFA: 0, // Resolu cote admin uniquement par resolveLineUnitCost
      unitPrice: Number(l.unitPrice) || 0,
    }));

    const subtotalHT = cleanLines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
    const tvaAmount = d.applyTva ? Math.round(subtotalHT * 0.18) : 0;
    const totalTTC = subtotalHT + tvaAmount;
    const docDate = new Date().toISOString().slice(0, 10);
    const id = `${d.entityId}-quote-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const code = `${codePrefixFor(d.entityId)}-${String(Date.now()).slice(-4)}`;
    const clientDisplay = d.company ? `${d.clientName} (${d.company})` : d.clientName;
    const title = `Devis Pro Forma — ${clientDisplay}`;

    const recordData = {
      docType: 'Devis',
      docDate,
      clientName: clientDisplay,
      clientPhone: d.phone,
      clientEmail: d.email,
      clientCompany: d.company,
      deliveryLocation: d.deliveryLocation || 'Dakar',
      applyTva: d.applyTva,
      subtotalHT,
      tvaAmount,
      totalTTC,
      totalCostHT: 0,
      grossMarginHT: subtotalHT,
      amountPaidFCFA: 0,
      notes: [
        d.deliveryLocation ? `Livraison : ${d.deliveryLocation}` : '',
        d.notes ? d.notes : '',
      ]
        .filter(Boolean)
        .join(' · '),
      source: 'portail-panier',
      lines: cleanLines,
    };

    try {
      await ensureWorkspaceTable();
      await prisma.$queryRawUnsafe(
        `INSERT INTO "EntityWorkspaceRecord" ("id", "entityId", "recordType", "title", "code", "status", "data", "createdBy", "createdAt", "updatedAt")
         VALUES ($1, $2, 'quote', $3, $4, 'En attente', $5::jsonb, 'portail-panier', NOW(), NOW())`,
        id,
        d.entityId,
        title,
        code,
        JSON.stringify(recordData)
      );
    } catch (dbErr) {
      console.error('[public/cart-quote] DB error:', dbErr);
      return NextResponse.json(
        {
          ok: true,
          persisted: false,
          quote: { id, code, title, docDate, subtotalHT, tvaAmount, totalTTC },
        },
        { status: 201 }
      );
    }

    await archiveToEntityGed({
      entityId: d.entityId,
      kind: 'quote',
      reference: code,
      title: `${code} - ${clientDisplay}`,
      category: 'Devis Pro Forma',
      source: 'portail-panier',
      fields: [
        ['Référence', code],
        ['Date', docDate],
        ['Client', clientDisplay],
        ['Téléphone', d.phone],
        ['Email', d.email || ''],
        ['Livraison', d.deliveryLocation || 'Dakar'],
        ['Sous-total HT', `${Math.round(subtotalHT).toLocaleString('fr-FR')} FCFA`],
        ['TVA (18%)', `${Math.round(tvaAmount).toLocaleString('fr-FR')} FCFA`],
        ['Total TTC', `${Math.round(totalTTC).toLocaleString('fr-FR')} FCFA`],
        ['Notes', d.notes || ''],
      ],
      lines: cleanLines.map(
        (l, idx) =>
          `${idx + 1}. [${l.ref || 'ART'}] ${l.description} | Qte: ${l.qty} ${l.unit} | PU: ${Math.round(l.unitPrice).toLocaleString('fr-FR')} FCFA | Total: ${Math.round(l.qty * l.unitPrice).toLocaleString('fr-FR')} FCFA`
      ),
    });

    return NextResponse.json(
      {
        ok: true,
        persisted: true,
        quote: {
          id,
          code,
          title,
          docDate,
          subtotalHT,
          tvaAmount,
          totalTTC,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Requête JSON invalide.' }, { status: 400 });
  }
}
