'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Calculator,
  FileCheck2,
  Receipt,
  Wallet,
  Plus,
  Pencil,
  Trash2,
  Search,
  Printer,
  Share2,
  ArrowRightCircle,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Download,
  X,
  Save,
  XCircle,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import type { WorkspaceItem } from './UnifiedEntityCrudWorkspace';
import { AdminCompactModal } from './AdminCompactModal';

export type ProfitabilityEntityId = 'p2m' | 'sbs-logistik' | 'sbs-industries';
export type ProfitabilityView = 'overview' | 'costs' | 'quotes' | 'invoices' | 'expenses';

export interface CatalogSeedItem {
  externalId: string;
  ref: string;
  name: string;
  category: string;
  unit: string;
  sellingPriceFCFA: number;
  baseCostFCFA?: number;
  logisticsCostFCFA?: number;
  extraCostFCFA?: number;
}

export interface ProfitabilityLine {
  costItemId?: string;
  ref?: string;
  description: string;
  qty: number;
  unit: string;
  unitCostFCFA: number;
  unitPrice: number;
}

export interface StockSyncAlertItem {
  ref: string;
  name: string;
  stockQty: number;
  unitLabel: string;
  alertThreshold: number;
}

export interface EntityProfitabilityWorkspaceProps {
  entityId: ProfitabilityEntityId;
  initialView?: ProfitabilityView;
  catalogItems?: CatalogSeedItem[];
  onSyncCatalogPrice?: (externalId: string, newSellingPrice: number) => Promise<void>;
  onInvoiceStockSync?: (payload: {
    previousLines: ProfitabilityLine[];
    nextLines: ProfitabilityLine[];
    invoiceCode: string;
  }) => Promise<{ triggeredAlerts?: StockSyncAlertItem[] } | void>;
}

interface EntityProfitabilityConfig {
  name: string;
  legalHeader: string;
  addressLine: string;
  phoneLine: string;
  subtitle: string;
  families: string[];
  units: string[];
  baseCostLabel: string;
  logisticsCostLabel: string;
  extraCostLabel: string;
  unitCostTitle: string;
  sellingTitle: string;
  expenseCategories: string[];
  quickExpensePresets: Array<{ label: string; category: string }>;
  accentBtn: string;
  accentBadge: string;
}

const ENTITY_PROFITABILITY_CONFIG: Record<ProfitabilityEntityId, EntityProfitabilityConfig> = {
  p2m: {
    name: 'P2M SHOWROOM',
    legalHeader: 'P2M SHOWROOM · Polytech Matériaux & Matériels',
    addressLine: 'Écosystème Magatte Niang · Dakar, Sénégal',
    phoneLine: 'Tél. +221 77 566 48 06 · www.magatteniang-expert.sn',
    subtitle:
      'Prix de revient & vente (carreaux, robinets, sanitaires, accessoires), devis séparés des factures et résultat brut après charges.',
    families: [
      'Carreaux (Grès cérame, Porcelaine, Marbre, Faïence)',
      'Robinetterie (Mitigeurs, Colonnes douche, Robinets)',
      'Sanitaires (WC, Lavabos, Vasques, Chauffe-eau)',
      'Accessoires & Pose (Colle ciment, Joints, Croisillons, Baguettes, Siphons)',
      'Autre matériel P2M',
    ],
    units: ['m²', 'pièce', 'sac', 'carton', 'kit', 'ml', 'forfait'],
    baseCostLabel: "Prix d'achat fournisseur / usine",
    logisticsCostLabel: 'Transport, Douane / Transit & Approche',
    extraCostLabel: 'Manutention, Stockage & Casse',
    unitCostTitle: 'Prix de revient',
    sellingTitle: 'Prix de vente HT',
    expenseCategories: [
      'Location Showroom & Dépôt',
      'Courant / Électricité (Senelec / Woyofal)',
      "Eau (SEN'EAU)",
      'Repas & Restauration équipe',
      'Transport, Livraison & Manutention',
      'Salaires & Commissions vendeurs',
      'Téléphone, Internet & Fournitures',
      'Autre charge (à préciser)',
    ],
    quickExpensePresets: [
      { label: '+ Location', category: 'Location Showroom & Dépôt' },
      { label: '+ Courant / Électricité', category: 'Courant / Électricité (Senelec / Woyofal)' },
      { label: '+ Repas', category: 'Repas & Restauration équipe' },
      { label: '+ Autre à préciser', category: 'Autre charge (à préciser)' },
    ],
    accentBtn: 'bg-sky-500 hover:bg-sky-400 text-slate-950',
    accentBadge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  'sbs-logistik': {
    name: 'SB-S LOGISTIK',
    legalHeader: 'SB-S LOGISTIK · Flotte Lourde & Engins BTP',
    addressLine: 'Zone Franche Industrielle de Mbao · Dakar, Sénégal',
    phoneLine: 'Tél. +221 77 566 48 06 · www.magatteniang-expert.sn',
    subtitle:
      "Coût de revient réel par engin/mission (gasoil, opérateur, entretien), devis location séparés des factures et résultat brut d'exploitation.",
    families: [
      'Levage lourd (Grues 50T, Nacelles, Camions-grues)',
      'Bétonnage (Pompes 36m, Toupies 10 m³)',
      'Terrassement & Compactage (Chargeuses, Pelles, Compacteurs)',
      'Transport chantier (Bennes 40T, Porte-chars 50T)',
      'Autre matériel / prestation logistique',
    ],
    units: ['jour', 'heure', 'voyage', 'mois', 'forfait', 'km'],
    baseCostLabel: 'Carburant / Gasoil de base',
    logisticsCostLabel: 'Opérateur / Chauffeur / Grutier & Indemnité',
    extraCostLabel: 'Entretien préventif, Pneus & Hydraulique',
    unitCostTitle: 'Coût de revient',
    sellingTitle: 'Tarif location HT',
    expenseCategories: [
      'Carburant / Gasoil flotte & groupe',
      'Entretien, Pièces de rechange, Pneus & Hydraulique',
      'Location Base logistique / Parking',
      'Courant / Électricité atelier (Senelec / Woyofal)',
      'Repas & Indemnités chauffeurs / opérateurs',
      'Assurances, Visites techniques & Taxes routières',
      'Salaires équipe logistique & gardiennage',
      'Autre charge (à préciser)',
    ],
    quickExpensePresets: [
      { label: '+ Gasoil flotte', category: 'Carburant / Gasoil flotte & groupe' },
      { label: '+ Location base', category: 'Location Base logistique / Parking' },
      { label: '+ Courant / Électricité', category: 'Courant / Électricité atelier (Senelec / Woyofal)' },
      { label: '+ Repas chauffeurs', category: 'Repas & Indemnités chauffeurs / opérateurs' },
    ],
    accentBtn: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
    accentBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  'sbs-industries': {
    name: 'SB-S INDUSTRIES',
    legalHeader: 'SB-S INDUSTRIES · Centrale BPE & Préfabrication Mbao',
    addressLine: 'Mbao Ville Neuve, Villa S/04, Route Nationale · Dakar',
    phoneLine: 'Tél. +221 33 871 08 61 / 77 566 48 06 · www.magatteniang-expert.sn',
    subtitle:
      "Prix de revient unitaire (matières, MOD, frais fixes) vs prix de vente BPE/briques/pavés, devis séparés des factures et résultat brut réel.",
    families: [
      "Béton Prêt à l'Emploi (BPE C15/C20/C25/C30/C35)",
      'Briques & Agglos creux / pleins',
      'Hourdis / Entrevous',
      'Pavés autobloquants & Bordures',
      'Location & Préfabriqués',
    ],
    units: ['m³', 'unité', 'm²', 'palette', 'camion', 'jour', 'forfait'],
    baseCostLabel: "Prix d'achat / Coût de production unitaire (devient le coût de revient)",
    logisticsCostLabel: "Main d'œuvre directe / Transport & Énergie (optionnel)",
    extraCostLabel: 'Frais fixes / Livraison / Casse (optionnel)',
    unitCostTitle: 'Prix de revient',
    sellingTitle: 'Prix de vente HT',
    expenseCategories: [
      'Courant / Électricité Centrale & Pondeuse (Senelec)',
      'Location site industriel / Dépôt',
      "Eau industrielle / Forage / SEN'EAU",
      'Repas & Restauration ouvriers usine',
      'Carburant / Gasoil chargeuse, toupies & groupe',
      'Entretien moules, malaxeur & centrale',
      'Salaires équipe fixe & journaliers',
      'Autre charge (à préciser)',
    ],
    quickExpensePresets: [
      { label: '+ Courant Senelec', category: 'Courant / Électricité Centrale & Pondeuse (Senelec)' },
      { label: '+ Location site', category: 'Location site industriel / Dépôt' },
      { label: '+ Repas ouvriers', category: 'Repas & Restauration ouvriers usine' },
      { label: '+ Autre à préciser', category: 'Autre charge (à préciser)' },
    ],
    accentBtn: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
    accentBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
};

const formatFCFA = (n: number) => `${Math.round(Number(n) || 0).toLocaleString('fr-FR')} F`;
const formatFCFAPrint = (n: number) =>
  `${Math.round(Number(n) || 0).toLocaleString('fr-FR')} FCFA`;

const MONTH_NAMES_FR = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${MONTH_NAMES_FR[(m - 1) % 12] || m} ${y}`;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizePhoneForWa(phone: string): string {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('221')) return digits;
  if (digits.length === 9 && /^(70|75|76|77|78|33)/.test(digits)) return `221${digits}`;
  return digits;
}

function getItemMonth(item: WorkspaceItem): string {
  const raw = item.data?.docDate || item.data?.expenseDate || item.createdAt || '';
  return String(raw).slice(0, 7);
}

export function EntityProfitabilityWorkspace({
  entityId,
  initialView = 'overview',
  catalogItems = [],
  onSyncCatalogPrice,
  onInvoiceStockSync,
}: EntityProfitabilityWorkspaceProps) {
  const cfg = ENTITY_PROFITABILITY_CONFIG[entityId];

  const [view, setView] = useState<ProfitabilityView>(initialView);
  const [items, setItems] = useState<WorkspaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importingCatalog, setImportingCatalog] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [dbOfflineMode, setDbOfflineMode] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Modals
  const [costModalOpen, setCostModalOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<WorkspaceItem | null>(null);
  const [docModalType, setDocModalType] = useState<'quote' | 'invoice' | null>(null);
  const [editingDoc, setEditingDoc] = useState<WorkspaceItem | null>(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<WorkspaceItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceItem | null>(null);

  // Cost Item Form
  const [cCode, setCCode] = useState('');
  const [cName, setCName] = useState('');
  const [cFamily, setCFamily] = useState(cfg.families[0]);
  const [cUnit, setCUnit] = useState(cfg.units[0]);
  const [cBaseCost, setCBaseCost] = useState(0);
  const [cLogisticsCost, setCLogisticsCost] = useState(0);
  const [cExtraCost, setCExtraCost] = useState(0);
  const [cSellingPrice, setCSellingPrice] = useState(0);
  const [cExternalId, setCExternalId] = useState('');
  const [cNotes, setCNotes] = useState('');

  // Quote / Invoice Form
  const [dCode, setDCode] = useState('');
  const [dTitle, setDTitle] = useState('');
  const [dClientName, setDClientName] = useState('');
  const [dClientPhone, setDClientPhone] = useState('');
  const [dDate, setDDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dStatus, setDStatus] = useState('En attente');
  const [dPaymentMethod, setDPaymentMethod] = useState('Virement bancaire');
  const [dAmountPaid, setDAmountPaid] = useState(0);
  const [dApplyTva, setDApplyTva] = useState(true);
  const [dIsReceipt, setDIsReceipt] = useState(false);
  const [dNotes, setDNotes] = useState('');
  const [dLines, setDLines] = useState<ProfitabilityLine[]>([
    { description: '', qty: 1, unit: cfg.units[0], unitCostFCFA: 0, unitPrice: 0 },
  ]);

  // Expense Form
  const [eCategory, setECategory] = useState(cfg.expenseCategories[0]);
  const [eCustomLabel, setECustomLabel] = useState('');
  const [eAmount, setEAmount] = useState(0);
  const [eDate, setEDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ePaymentMethod, setEPaymentMethod] = useState('Espèces');
  const [eVendor, setEVendor] = useState('');
  const [eNotes, setENotes] = useState('');

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  const notify = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const storageKey = `mn_entity_workspace_v1_${entityId}`;

  const readLocalCache = useCallback((): WorkspaceItem[] => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [storageKey]);

  const writeLocalCache = useCallback(
    (rows: WorkspaceItem[]) => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(rows));
      } catch {
        // ignore quota errors
      }
    },
    [storageKey]
  );

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/entity-workspace/${entityId}`, { cache: 'no-store' });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const serverItems: WorkspaceItem[] = Array.isArray(data.items) ? data.items : [];
      const offline = Boolean(data.dbOfflineMode);
      setDbOfflineMode(offline);
      if (offline) {
        const cached = readLocalCache();
        const byId = new Map<string, WorkspaceItem>();
        for (const it of [...serverItems, ...cached]) byId.set(it.id, it);
        const merged = Array.from(byId.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setItems(merged);
        writeLocalCache(merged);
      } else {
        setItems(serverItems);
        writeLocalCache(serverItems);
      }
    } catch (err: any) {
      const cached = readLocalCache();
      if (cached.length > 0) {
        setItems(cached);
        setDbOfflineMode(true);
      }
      notify('err', err?.message || 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, [entityId, notify, readLocalCache, writeLocalCache]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Derived lists
  const clients = useMemo(
    () => items.filter((i) => i.recordType === 'client'),
    [items]
  );

  const costItems = useMemo(
    () => items.filter((i) => (i.recordType as string) === 'cost_item'),
    [items]
  );

  const allQuotes = useMemo(
    () =>
      items.filter(
        (i) =>
          (i.recordType as string) === 'quote' ||
          (i.recordType === 'invoice' && i.data?.docType === 'Devis')
      ),
    [items]
  );

  const allInvoices = useMemo(
    () =>
      items.filter(
        (i) => i.recordType === 'invoice' && i.data?.docType !== 'Devis'
      ),
    [items]
  );

  const allExpenses = useMemo(
    () => items.filter((i) => (i.recordType as string) === 'expense'),
    [items]
  );

  // Month options
  const availableMonths = useMemo(() => {
    const set = new Set<string>([new Date().toISOString().slice(0, 7)]);
    for (const it of [...allQuotes, ...allInvoices, ...allExpenses]) {
      const m = getItemMonth(it);
      if (/^\d{4}-\d{2}$/.test(m)) set.add(m);
    }
    return Array.from(set).sort().reverse();
  }, [allExpenses, allInvoices, allQuotes]);

  const matchesMonth = useCallback(
    (item: WorkspaceItem) => {
      if (selectedMonth === 'all') return true;
      return getItemMonth(item) === selectedMonth;
    },
    [selectedMonth]
  );

  const quotes = useMemo(() => allQuotes.filter(matchesMonth), [allQuotes, matchesMonth]);
  const invoices = useMemo(() => allInvoices.filter(matchesMonth), [allInvoices, matchesMonth]);
  const expenses = useMemo(() => allExpenses.filter(matchesMonth), [allExpenses, matchesMonth]);

  // Unified Article Lookup (saved cost_item + catalogItems)
  const unifiedArticles = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        costItemId?: string;
        externalId?: string;
        ref: string;
        name: string;
        family: string;
        unit: string;
        unitCostFCFA: number;
        sellingPriceFCFA: number;
        fromCostRegistry: boolean;
      }
    >();

    for (const c of costItems) {
      const base = Number(c.data?.baseCostFCFA) || 0;
      const log = Number(c.data?.logisticsCostFCFA) || 0;
      const ext = Number(c.data?.extraCostFCFA) || 0;
      const unitCost =
        c.data?.unitCostFCFA !== undefined ? Number(c.data.unitCostFCFA) || 0 : base + log + ext;
      const refKey = (c.code || c.title).trim().toUpperCase();
      map.set(refKey, {
        key: c.id,
        costItemId: c.id,
        externalId: c.data?.externalId || '',
        ref: c.code || '',
        name: c.title,
        family: c.data?.family || cfg.families[0],
        unit: c.data?.unit || cfg.units[0],
        unitCostFCFA: unitCost,
        sellingPriceFCFA: Number(c.data?.sellingPriceFCFA) || 0,
        fromCostRegistry: true,
      });
    }

    for (const cat of catalogItems) {
      const refKey = (cat.ref || cat.name).trim().toUpperCase();
      if (!map.has(refKey)) {
        const unitCost =
          (Number(cat.baseCostFCFA) || 0) +
          (Number(cat.logisticsCostFCFA) || 0) +
          (Number(cat.extraCostFCFA) || 0);
        map.set(refKey, {
          key: `cat-${cat.externalId}`,
          externalId: cat.externalId,
          ref: cat.ref,
          name: cat.name,
          family: cat.category,
          unit: cat.unit || cfg.units[0],
          unitCostFCFA: unitCost,
          sellingPriceFCFA: Number(cat.sellingPriceFCFA) || 0,
          fromCostRegistry: false,
        });
      }
    }

    return Array.from(map.values());
  }, [catalogItems, cfg.families, cfg.units, costItems]);

  const unimportedCatalogCount = useMemo(() => {
    const existingRefs = new Set(costItems.map((c) => (c.code || '').trim().toUpperCase()));
    const existingExternalIds = new Set(
      costItems.map((c) => String(c.data?.externalId || '').trim()).filter(Boolean)
    );
    return catalogItems.filter(
      (cat) =>
        !existingExternalIds.has(cat.externalId) &&
        !existingRefs.has((cat.ref || '').trim().toUpperCase())
    ).length;
  }, [catalogItems, costItems]);

  // Helper to get line unit cost (using snapshot on line, or lookup in costItems/catalog)
  const resolveLineUnitCost = useCallback(
    (line: Partial<ProfitabilityLine>): number => {
      if (line.unitCostFCFA !== undefined && Number(line.unitCostFCFA) > 0) {
        return Number(line.unitCostFCFA) || 0;
      }
      if (line.costItemId) {
        const match = costItems.find((c) => c.id === line.costItemId);
        if (match) {
          return Number(match.data?.unitCostFCFA) || 0;
        }
      }
      if (line.ref) {
        const refMatch = unifiedArticles.find(
          (a) => a.ref.toUpperCase() === String(line.ref).toUpperCase()
        );
        if (refMatch) return refMatch.unitCostFCFA;
      }
      const desc = String(line.description || '').trim().toLowerCase();
      if (desc) {
        const nameMatch = unifiedArticles.find(
          (a) =>
            a.name.trim().toLowerCase() === desc ||
            `${a.ref} — ${a.name}`.trim().toLowerCase() === desc
        );
        if (nameMatch) return nameMatch.unitCostFCFA;
      }
      return Number(line.unitCostFCFA) || 0;
    },
    [costItems, unifiedArticles]
  );

  // Financial Metrics Calculation (Strict Devis vs Factures)
  const metrics = useMemo(() => {
    const activeQuotes = quotes.filter(
      (q) =>
        q.status !== 'Converti en Facture' &&
        !String(q.status || '').startsWith('Sans suite')
    );
    const quotesPipelineTTC = activeQuotes.reduce(
      (s, q) => s + (Number(q.data?.totalTTC) || 0),
      0
    );
    const lostQuotesCount = quotes.filter((q) =>
      String(q.status || '').startsWith('Sans suite')
    ).length;

    const validInvoices = invoices.filter((inv) => inv.status !== 'Annulée');
    let caHT = 0;
    let caTTC = 0;
    let collectedTTC = 0;
    let cogsCost = 0;

    for (const inv of validInvoices) {
      const lines: ProfitabilityLine[] = Array.isArray(inv.data?.lines) ? inv.data.lines : [];
      const lineHT = lines.reduce(
        (s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
        0
      );
      const subHT = Number(inv.data?.subtotalHT ?? lineHT) || 0;
      const totTTC = Number(inv.data?.totalTTC ?? subHT) || 0;
      const lineCost = lines.reduce(
        (s, l) => s + (Number(l.qty) || 0) * resolveLineUnitCost(l),
        0
      );
      const paid =
        inv.status === 'Payée' && inv.data?.amountPaidFCFA === undefined
          ? totTTC
          : Number(inv.data?.amountPaidFCFA) || 0;

      caHT += subHT;
      caTTC += totTTC;
      collectedTTC += Math.min(totTTC, Math.max(0, paid));
      cogsCost += lineCost;
    }

    const commercialMargin = caHT - cogsCost;
    const commercialMarginPct = caHT > 0 ? (commercialMargin / caHT) * 100 : 0;

    const expensesByCategoryMap = new Map<string, number>();
    let totalExpenses = 0;
    for (const exp of expenses) {
      const amt = Number(exp.data?.amountFCFA) || 0;
      const cat = String(exp.data?.category || 'Autre charge (à préciser)');
      totalExpenses += amt;
      expensesByCategoryMap.set(cat, (expensesByCategoryMap.get(cat) || 0) + amt);
    }

    const expensesBreakdown = Array.from(expensesByCategoryMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const grossResultAfterCharges = commercialMargin - totalExpenses;
    const netResultPct = caHT > 0 ? (grossResultAfterCharges / caHT) * 100 : 0;
    const breakEvenCA =
      commercialMarginPct > 0 ? totalExpenses / (commercialMarginPct / 100) : 0;

    const lossMakingArticles = costItems.filter((c) => {
      const rev = Number(c.data?.unitCostFCFA) || 0;
      const pv = Number(c.data?.sellingPriceFCFA) || 0;
      return rev > 0 && pv <= rev;
    }).length;

    return {
      activeQuotesCount: activeQuotes.length,
      lostQuotesCount,
      quotesPipelineTTC,
      validInvoicesCount: validInvoices.length,
      caHT,
      caTTC,
      collectedTTC,
      dueTTC: Math.max(0, caTTC - collectedTTC),
      cogsCost,
      commercialMargin,
      commercialMarginPct,
      totalExpenses,
      expensesBreakdown,
      grossResultAfterCharges,
      netResultPct,
      breakEvenCA,
      lossMakingArticles,
    };
  }, [costItems, expenses, invoices, quotes, resolveLineUnitCost]);

  const filterList = useCallback(
    (list: WorkspaceItem[]) => {
      const q = search.trim().toLowerCase();
      if (!q) return list;
      return list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          (i.code || '').toLowerCase().includes(q) ||
          (i.status || '').toLowerCase().includes(q) ||
          JSON.stringify(i.data || {}).toLowerCase().includes(q)
      );
    },
    [search]
  );

  // Generic API save helper
  const persistRecord = async (
    recordType: string,
    payload: { title: string; code?: string; status: string; data: Record<string, any> },
    editing?: WorkspaceItem | null
  ): Promise<WorkspaceItem> => {
    const method = editing ? 'PUT' : 'POST';
    const body = editing ? { ...payload, id: editing.id } : { ...payload, recordType };

    const res = await fetch(`/api/entity-workspace/${entityId}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const resData = await res.json().catch(() => ({}));

    if (!res.ok) {
      if (editing && dbOfflineMode && res.status === 404) {
        const localUpdated: WorkspaceItem = {
          ...editing,
          title: payload.title,
          code: payload.code || editing.code,
          status: payload.status,
          data: { ...(editing.data || {}), ...payload.data },
          updatedAt: new Date().toISOString(),
        };
        setItems((prev) => {
          const next = prev.map((it) => (it.id === editing.id ? localUpdated : it));
          writeLocalCache(next);
          return next;
        });
        return localUpdated;
      }
      throw new Error(resData.error || 'Enregistrement impossible.');
    }

    if (resData.dbOfflineMode) setDbOfflineMode(true);
    const saved: WorkspaceItem = resData.item;
    setItems((prev) => {
      const next = editing
        ? prev.map((it) => (it.id === editing.id ? saved : it))
        : [saved, ...prev];
      writeLocalCache(next);
      return next;
    });
    return saved;
  };

  // Batch import missing catalog items into Cost Registry
  const handleImportCatalogItems = async () => {
    if (catalogItems.length === 0) return;
    setImportingCatalog(true);
    let created = 0;
    try {
      const existingRefs = new Set(costItems.map((c) => (c.code || '').trim().toUpperCase()));
      const existingExt = new Set(
        costItems.map((c) => String(c.data?.externalId || '').trim()).filter(Boolean)
      );

      for (const cat of catalogItems) {
        const refUpper = (cat.ref || '').trim().toUpperCase();
        if (existingExt.has(cat.externalId) || (refUpper && existingRefs.has(refUpper))) {
          continue;
        }
        const base = Number(cat.baseCostFCFA) || 0;
        const log = Number(cat.logisticsCostFCFA) || 0;
        const ext = Number(cat.extraCostFCFA) || 0;
        const unitCost = base + log + ext;
        await persistRecord('cost_item', {
          title: cat.name,
          code: cat.ref,
          status: 'Actif',
          data: {
            externalId: cat.externalId,
            family: cat.category || cfg.families[0],
            unit: cat.unit || cfg.units[0],
            baseCostFCFA: base,
            logisticsCostFCFA: log,
            extraCostFCFA: ext,
            unitCostFCFA: unitCost,
            sellingPriceFCFA: Number(cat.sellingPriceFCFA) || 0,
            notes: 'Importé depuis le catalogue officiel.',
          },
        });
        created += 1;
      }
      if (created > 0) {
        notify('ok', `${created} article(s) importé(s) dans la grille Prix de revient / Vente.`);
      } else {
        notify('ok', 'Tous les articles du catalogue sont déjà présents.');
      }
    } catch (err: any) {
      notify('err', err?.message || "Erreur lors de l'import catalogue.");
    } finally {
      setImportingCatalog(false);
    }
  };

  // --- Cost Item Modal Handlers ---
  const openCostModal = (item?: WorkspaceItem) => {
    if (item) {
      setEditingCost(item);
      setCCode(item.code || '');
      setCName(item.title);
      setCFamily(item.data?.family || cfg.families[0]);
      setCUnit(item.data?.unit || cfg.units[0]);
      setCBaseCost(Number(item.data?.baseCostFCFA) || 0);
      setCLogisticsCost(Number(item.data?.logisticsCostFCFA) || 0);
      setCExtraCost(Number(item.data?.extraCostFCFA) || 0);
      setCSellingPrice(Number(item.data?.sellingPriceFCFA) || 0);
      setCExternalId(item.data?.externalId || '');
      setCNotes(item.data?.notes || '');
    } else {
      setEditingCost(null);
      setCCode('');
      setCName('');
      setCFamily(cfg.families[0]);
      setCUnit(cfg.units[0]);
      setCBaseCost(0);
      setCLogisticsCost(0);
      setCExtraCost(0);
      setCSellingPrice(0);
      setCExternalId('');
      setCNotes('');
    }
    setCostModalOpen(true);
  };

  const handleSaveCostItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return notify('err', "La désignation de l'article est requise.");
    setSaving(true);
    try {
      const unitCostFCFA =
        (Number(cBaseCost) || 0) + (Number(cLogisticsCost) || 0) + (Number(cExtraCost) || 0);
      await persistRecord(
        'cost_item',
        {
          title: cName.trim(),
          code: cCode.trim(),
          status: 'Actif',
          data: {
            externalId: cExternalId.trim(),
            family: cFamily,
            unit: cUnit.trim() || cfg.units[0],
            baseCostFCFA: Number(cBaseCost) || 0,
            logisticsCostFCFA: Number(cLogisticsCost) || 0,
            extraCostFCFA: Number(cExtraCost) || 0,
            unitCostFCFA,
            sellingPriceFCFA: Number(cSellingPrice) || 0,
            notes: cNotes.trim(),
          },
        },
        editingCost
      );
      setCostModalOpen(false);
      setEditingCost(null);
      notify('ok', editingCost ? 'Article et marge mis à jour.' : 'Article ajouté avec prix de revient.');
    } catch (err: any) {
      notify('err', err?.message || 'Erreur sauvegarde article.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncPriceToPublic = async (costItem: WorkspaceItem) => {
    if (!onSyncCatalogPrice) return;
    const extId =
      costItem.data?.externalId ||
      catalogItems.find((c) => c.ref.toUpperCase() === (costItem.code || '').toUpperCase())
        ?.externalId;
    if (!extId) {
      return notify('err', 'Cet article ne possède pas de lien vers le catalogue public.');
    }
    setSyncingId(costItem.id);
    try {
      await onSyncCatalogPrice(extId, Number(costItem.data?.sellingPriceFCFA) || 0);
      notify('ok', `Prix de vente de "${costItem.title}" synchronisé sur le catalogue public !`);
    } catch (err: any) {
      notify('err', err?.message || 'Synchronisation catalogue impossible.');
    } finally {
      setSyncingId(null);
    }
  };

  // --- Quote / Invoice Modal Handlers ---
  const openDocModal = (type: 'quote' | 'invoice', item?: WorkspaceItem) => {
    setDocModalType(type);
    if (item) {
      setEditingDoc(item);
      const d = item.data || {};
      setDCode(item.code || '');
      setDTitle(item.title || '');
      setDClientName(d.clientName || '');
      setDClientPhone(d.clientPhone || '');
      setDDate(String(d.docDate || item.createdAt).slice(0, 10));
      setDStatus(
        item.status || (type === 'quote' ? 'En attente' : 'Émise / À régler')
      );
      setDPaymentMethod(d.paymentMethod || 'Virement bancaire');
      setDAmountPaid(Number(d.amountPaidFCFA) || 0);
      setDApplyTva(d.applyTva !== false);
      setDIsReceipt(d.docType === 'Reçu de paiement' || Boolean(d.isReceipt));
      setDNotes(d.notes || '');
      setDLines(
        Array.isArray(d.lines) && d.lines.length > 0
          ? d.lines.map((l: any) => ({
              costItemId: l.costItemId || '',
              ref: l.ref || '',
              description: l.description || '',
              qty: Number(l.qty) || 1,
              unit: l.unit || cfg.units[0],
              unitCostFCFA: resolveLineUnitCost(l),
              unitPrice: Number(l.unitPrice) || 0,
            }))
          : [{ description: '', qty: 1, unit: cfg.units[0], unitCostFCFA: 0, unitPrice: 0 }]
      );
    } else {
      setEditingDoc(null);
      const yr = new Date().getFullYear();
      const entityTag = entityId === 'p2m' ? 'P2M' : entityId === 'sbs-industries' ? 'SBS-IND' : 'SBS-LOG';
      const prefix = type === 'quote' ? `DEV-${entityTag}-${yr}-` : `FAC-${entityTag}-${yr}-`;
      const existingList = type === 'quote' ? quotes : invoices;
      let maxSeq = 0;
      for (const row of existingList) {
        const m = String(row.code || '').match(/(\d+)$/);
        if (m) maxSeq = Math.max(maxSeq, Number(m[1]) || 0);
      }
      const nextNum = Math.max(maxSeq, existingList.length) + 1;
      setDCode(`${prefix}${String(nextNum).padStart(4, '0')}`);
      setDTitle('');
      setDClientName('');
      setDClientPhone('');
      setDDate(new Date().toISOString().slice(0, 10));
      setDStatus(type === 'quote' ? 'En attente' : 'Émise / À régler');
      setDPaymentMethod('Virement bancaire');
      setDAmountPaid(0);
      setDApplyTva(true);
      setDIsReceipt(false);
      setDNotes('');
      setDLines([
        { description: '', qty: 1, unit: cfg.units[0], unitCostFCFA: 0, unitPrice: 0 },
      ]);
    }
  };

  const applyArticleToLine = (idx: number, articleKey: string) => {
    const found = unifiedArticles.find((a) => a.key === articleKey);
    if (!found) return;
    setDLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              costItemId: found.costItemId || '',
              ref: found.ref,
              description: found.ref ? `${found.ref} — ${found.name}` : found.name,
              unit: found.unit,
              unitCostFCFA: found.unitCostFCFA,
              unitPrice: found.sellingPriceFCFA,
            }
          : l
      )
    );
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docModalType) return;
    if (!dClientName.trim()) return notify('err', 'Le nom du client est requis.');
    const cleanLines = dLines.filter((l) => l.description.trim());
    if (cleanLines.length === 0) {
      return notify('err', 'Ajoutez au moins une ligne de matériel ou prestation.');
    }

    setSaving(true);
    try {
      const subtotalHT = cleanLines.reduce(
        (s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
        0
      );
      const totalCostHT = cleanLines.reduce(
        (s, l) => s + (Number(l.qty) || 0) * (Number(l.unitCostFCFA) || 0),
        0
      );
      const tvaAmount = dApplyTva ? Math.round(subtotalHT * 0.18) : 0;
      const totalTTC = subtotalHT + tvaAmount;
      const amountPaidFCFA =
        docModalType === 'invoice'
          ? dStatus === 'Payée'
            ? totalTTC
            : Math.min(totalTTC, Math.max(0, Number(dAmountPaid) || 0))
          : 0;
      const isReceiptDoc = docModalType === 'invoice' && dIsReceipt;
      const label = docModalType === 'quote' ? 'Devis' : isReceiptDoc ? 'Reçu de paiement' : 'Facture';
      const title = dTitle.trim() || `${label} — ${dClientName.trim()}`;

      // Keep legacy recordType if editing a legacy Devis stored under 'invoice'
      const targetRecordType = editingDoc ? editingDoc.recordType : docModalType;

      const savedDoc = await persistRecord(
        targetRecordType,
        {
          title,
          code: dCode.trim(),
          status: dStatus,
          data: {
            docType: label,
            isReceipt: isReceiptDoc,
            docDate: dDate,
            clientName: dClientName.trim(),
            clientPhone: dClientPhone.trim(),
            paymentMethod: dPaymentMethod,
            applyTva: dApplyTva,
            subtotalHT,
            tvaAmount,
            totalTTC,
            totalCostHT,
            grossMarginHT: subtotalHT - totalCostHT,
            amountPaidFCFA,
            notes: dNotes.trim(),
            lines: cleanLines,
          },
        },
        editingDoc
      );

      let stockAlertText = '';
      if (docModalType === 'invoice' && onInvoiceStockSync) {
        const wasActive = Boolean(editingDoc && editingDoc.status !== 'Annulée');
        const isActive = dStatus !== 'Annulée';
        const prevLines: ProfitabilityLine[] = wasActive && Array.isArray(editingDoc?.data?.lines)
          ? editingDoc!.data.lines
          : [];
        const nextLines: ProfitabilityLine[] = isActive ? cleanLines : [];
        if (prevLines.length > 0 || nextLines.length > 0) {
          const syncRes = await onInvoiceStockSync({
            previousLines: prevLines,
            nextLines,
            invoiceCode: savedDoc.code || dCode.trim() || 'FACTURE',
          }).catch(() => undefined);
          if (syncRes?.triggeredAlerts && syncRes.triggeredAlerts.length > 0) {
            stockAlertText =
              ' ⚠️ ALERTE STOCK : ' +
              syncRes.triggeredAlerts
                .map((a) => `${a.name} (${a.stockQty} ${a.unitLabel} ≤ ${a.alertThreshold})`)
                .join(', ');
          }
        }
      }

      setDocModalType(null);
      setEditingDoc(null);
      notify(
        'ok',
        docModalType === 'quote'
          ? 'Devis enregistré (séparé des factures et exclu du CA).'
          : `Facture enregistrée et intégrée au calcul du résultat brut.${stockAlertText}`
      );
    } catch (err: any) {
      notify('err', err?.message || 'Erreur lors de la sauvegarde du document.');
    } finally {
      setSaving(false);
    }
  };

  // Convert Quote -> Invoice ("Client a acheté")
  const handleConvertQuoteToInvoice = async (quote: WorkspaceItem) => {
    setSaving(true);
    try {
      const qData = quote.data || {};
      const lines: ProfitabilityLine[] = Array.isArray(qData.lines) ? qData.lines : [];
      const subtotalHT = lines.reduce(
        (s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
        0
      );
      const totalCostHT = lines.reduce(
        (s, l) => s + (Number(l.qty) || 0) * resolveLineUnitCost(l),
        0
      );
      const applyTva = qData.applyTva !== false;
      const tvaAmount = applyTva ? Math.round(subtotalHT * 0.18) : 0;
      const totalTTC = subtotalHT + tvaAmount;
      const today = new Date().toISOString().slice(0, 10);

      const createdInvoice = await persistRecord('invoice', {
        title: quote.title.replace(/^Devis\b/i, 'Facture'),
        status: 'Émise / À régler',
        data: {
          ...qData,
          docType: 'Facture',
          docDate: today,
          subtotalHT,
          tvaAmount,
          totalTTC,
          totalCostHT,
          grossMarginHT: subtotalHT - totalCostHT,
          amountPaidFCFA: 0,
          sourceQuoteId: quote.id,
          sourceQuoteCode: quote.code,
          lines: lines.map((l) => ({
            ...l,
            unitCostFCFA: resolveLineUnitCost(l),
          })),
        },
      });

      await persistRecord(
        quote.recordType,
        {
          title: quote.title,
          code: quote.code,
          status: 'Converti en Facture',
          data: {
            ...qData,
            convertedInvoiceId: createdInvoice.id,
            convertedInvoiceCode: createdInvoice.code,
            convertedAt: new Date().toISOString(),
          },
        },
        quote
      );

      let stockAlertText = '';
      if (onInvoiceStockSync && lines.length > 0) {
        const syncRes = await onInvoiceStockSync({
          previousLines: [],
          nextLines: lines,
          invoiceCode: createdInvoice.code || quote.code,
        }).catch(() => undefined);
        if (syncRes?.triggeredAlerts && syncRes.triggeredAlerts.length > 0) {
          stockAlertText =
            ' ⚠️ ALERTE STOCK : ' +
            syncRes.triggeredAlerts
              .map((a) => `${a.name} (${a.stockQty} ${a.unitLabel} ≤ ${a.alertThreshold})`)
              .join(', ');
        }
      }

      notify(
        'ok',
        `Devis ${quote.code} converti en Facture ${createdInvoice.code} !${stockAlertText}`
      );
      setView('invoices');
    } catch (err: any) {
      notify('err', err?.message || 'Conversion en facture impossible.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkQuoteLost = async (quote: WorkspaceItem) => {
    setSaving(true);
    try {
      await persistRecord(
        quote.recordType,
        {
          title: quote.title,
          code: quote.code,
          status: "Sans suite (Client n'a pas acheté)",
          data: {
            ...(quote.data || {}),
            closedAt: new Date().toISOString(),
          },
        },
        quote
      );
      notify('ok', `Devis ${quote.code} classé "Sans suite" (non facturé).`);
    } catch (err: any) {
      notify('err', err?.message || 'Mise à jour impossible.');
    } finally {
      setSaving(false);
    }
  };

  // --- Expense Modal Handlers ---
  const openExpenseModal = (presetCategory?: string, item?: WorkspaceItem) => {
    if (item) {
      setEditingExpense(item);
      setECategory(item.data?.category || cfg.expenseCategories[0]);
      setECustomLabel(item.data?.customLabel || item.title || '');
      setEAmount(Number(item.data?.amountFCFA) || 0);
      setEDate(String(item.data?.expenseDate || item.createdAt).slice(0, 10));
      setEPaymentMethod(item.data?.paymentMethod || 'Espèces');
      setEVendor(item.data?.vendor || '');
      setENotes(item.data?.notes || '');
    } else {
      setEditingExpense(null);
      setECategory(presetCategory || cfg.expenseCategories[0]);
      setECustomLabel('');
      setEAmount(0);
      setEDate(new Date().toISOString().slice(0, 10));
      setEPaymentMethod('Espèces');
      setEVendor('');
      setENotes('');
    }
    setExpenseModalOpen(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (eAmount <= 0) return notify('err', 'Saisissez un montant de charge supérieur à 0.');
    if (eCategory === 'Autre charge (à préciser)' && !eCustomLabel.trim()) {
      return notify('err', 'Veuillez préciser le libellé exact de cette charge.');
    }
    setSaving(true);
    try {
      const displayTitle = eCustomLabel.trim()
        ? `${eCategory} — ${eCustomLabel.trim()}`
        : eCategory;
      await persistRecord(
        'expense',
        {
          title: displayTitle,
          status: 'Enregistrée',
          data: {
            category: eCategory,
            customLabel: eCustomLabel.trim(),
            amountFCFA: Number(eAmount) || 0,
            expenseDate: eDate,
            paymentMethod: ePaymentMethod,
            vendor: eVendor.trim(),
            notes: eNotes.trim(),
          },
        },
        editingExpense
      );
      setExpenseModalOpen(false);
      setEditingExpense(null);
      notify('ok', 'Charge enregistrée et déduite du résultat brut.');
    } catch (err: any) {
      notify('err', err?.message || 'Erreur lors de la sauvegarde de la charge.');
    } finally {
      setSaving(false);
    }
  };

  // --- Delete Handler ---
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/entity-workspace/${entityId}?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: 'DELETE' }
      );
      if (!res.ok && !dbOfflineMode) throw new Error('Suppression impossible.');
      if (
        onInvoiceStockSync &&
        deleteTarget.recordType === 'invoice' &&
        deleteTarget.data?.docType !== 'Devis' &&
        deleteTarget.status !== 'Annulée' &&
        Array.isArray(deleteTarget.data?.lines) &&
        deleteTarget.data.lines.length > 0
      ) {
        await onInvoiceStockSync({
          previousLines: deleteTarget.data.lines,
          nextLines: [],
          invoiceCode: deleteTarget.code,
        }).catch(() => undefined);
      }
      setItems((prev) => {
        const next = prev.filter((it) => it.id !== deleteTarget.id);
        writeLocalCache(next);
        return next;
      });
      notify('ok', `"${deleteTarget.title}" supprimé.`);
      setDeleteTarget(null);
    } catch (err: any) {
      notify('err', err?.message || 'Erreur suppression.');
    } finally {
      setSaving(false);
    }
  };

  // --- Client-facing A4 PDF Print (NEVER includes internal unit cost or margin!) ---
  const printClientDocument = (doc: WorkspaceItem, kind: 'quote' | 'invoice') => {
    const d = doc.data || {};
    const lines: ProfitabilityLine[] = Array.isArray(d.lines) ? d.lines : [];
    const isReceipt = kind === 'invoice' && (d.docType === 'Reçu de paiement' || Boolean(d.isReceipt));
    const hasTva = d.applyTva !== false;
    const taxTag = hasTva ? 'TTC' : 'HT';
    const docLabel =
      kind === 'quote'
        ? `DEVIS / PRO FORMA (${taxTag})`
        : isReceipt
          ? `REÇU DE PAIEMENT (${taxTag})`
          : `FACTURE (${taxTag})`;
    const w = window.open('', '_blank', 'width=900,height=720');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${escapeHtml(doc.code)} — ${escapeHtml(cfg.name)}</title>
    <style>
      body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;margin:28px;font-size:12px}
      .hdr{display:flex;justify-content:space-between;border-bottom:3px solid #0f172a;padding-bottom:12px;margin-bottom:18px}
      h1{margin:0;color:#0f172a;font-size:19px} .sub{color:#475569;font-size:11px;margin-top:4px;line-height:1.45}
      .box{background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:6px;margin-bottom:16px;line-height:1.5}
      table{width:100%;border-collapse:collapse;margin-bottom:16px}
      th{background:#0f172a;color:#fff;padding:8px;text-align:left;font-size:11px}
      td{border-bottom:1px solid #e2e8f0;padding:8px} .r{text-align:right}
      .tot{width:330px;margin-left:auto;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden}
      .tot div{display:flex;justify-content:space-between;padding:7px 12px;border-bottom:1px solid #e2e8f0}
      .tot .ttc{background:#0f172a;color:#fff;font-weight:700;font-size:14px}
      .note{margin-top:16px;padding:10px 12px;border-left:3px solid #0284c7;background:#f0f9ff;font-size:11px}
      @media print{button{display:none}}
    </style></head><body>
      <div class="hdr">
        <div>
          <h1>${escapeHtml(cfg.legalHeader)}</h1>
          <div class="sub">${escapeHtml(cfg.addressLine)}<br>${escapeHtml(cfg.phoneLine)}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:16px;font-weight:800;color:#0284c7">${docLabel}</div>
          <div>N° <strong>${escapeHtml(doc.code)}</strong></div>
          <div>Date : ${escapeHtml(d.docDate || new Date(doc.createdAt).toLocaleDateString('fr-FR'))}</div>
          <div>Statut : ${escapeHtml(doc.status)}</div>
        </div>
      </div>
      <div class="box">
        <strong>Client :</strong> ${escapeHtml(d.clientName || '—')} ${d.clientPhone ? `· Tél. ${escapeHtml(d.clientPhone)}` : ''}<br>
        <strong>Objet :</strong> ${escapeHtml(doc.title)}<br>
        ${kind === 'invoice' ? `<strong>Mode de règlement :</strong> ${escapeHtml(d.paymentMethod || 'Virement bancaire')}` : '<strong>Validité du devis :</strong> 15 jours (Devis non engageant avant confirmation de commande)'}
      </div>
      <table><thead><tr><th>Désignation</th><th class="r">Qté</th><th>Unité</th><th class="r">P.U. HT (FCFA)</th><th class="r">Total HT</th></tr></thead><tbody>
      ${lines
        .map(
          (l) =>
            `<tr><td>${escapeHtml(l.description)}</td><td class="r">${Number(l.qty) || 0}</td><td>${escapeHtml(l.unit)}</td><td class="r">${(Number(l.unitPrice) || 0).toLocaleString('fr-FR')}</td><td class="r"><strong>${((Number(l.qty) || 0) * (Number(l.unitPrice) || 0)).toLocaleString('fr-FR')}</strong></td></tr>`
        )
        .join('')}
      </tbody></table>
      <div class="tot">
        <div><span>Total HT</span><span>${formatFCFAPrint(d.subtotalHT || 0)}</span></div>
        ${hasTva ? `<div><span>TVA (18 %)</span><span>${formatFCFAPrint(d.tvaAmount || 0)}</span></div>` : `<div style="color:#64748b"><span>TVA (Hors Taxe)</span><span>Non applicable</span></div>`}
        <div class="ttc"><span>${kind === 'quote' ? `TOTAL PRO FORMA (${taxTag})` : isReceipt ? `MONTANT REÇU (${taxTag})` : `NET À PAYER (${taxTag})`}</span><span>${formatFCFAPrint(d.totalTTC || 0)}</span></div>
        ${kind === 'invoice' && Number(d.amountPaidFCFA) > 0 ? `<div><span>Déjà réglé</span><span>${formatFCFAPrint(d.amountPaidFCFA)}</span></div><div><span><strong>Reste dû</strong></span><span><strong>${formatFCFAPrint(Math.max(0, (Number(d.totalTTC) || 0) - (Number(d.amountPaidFCFA) || 0)))}</strong></span></div>` : ''}
      </div>
      <div class="note">
        <strong>${isReceipt ? 'Quittance :' : 'Arrêté :'}</strong> ${isReceipt ? 'Reçu la somme totale de' : 'Arrêté le présent document à la somme de'} <strong>${formatFCFAPrint(d.totalTTC || 0)} ${taxTag}</strong>.
        ${d.notes ? `<br><strong>Observations :</strong> ${escapeHtml(d.notes)}` : ''}
      </div>
      <div style="margin-top:28px;text-align:right"><button onclick="window.print()" style="padding:10px 18px;background:#0f172a;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:700">Imprimer / Enregistrer PDF</button></div>
    </body></html>`);
    w.document.close();
  };

  // --- Internal Executive Gross Result A4 Report ---
  const printProfitabilityReport = () => {
    const periodLabel =
      selectedMonth === 'all' ? 'Toutes les périodes cumulées' : formatMonthLabel(selectedMonth);
    const w = window.open('', '_blank', 'width=940,height=760');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Résultat Brut — ${escapeHtml(cfg.name)}</title>
    <style>
      body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;margin:28px;font-size:12px}
      .hdr{display:flex;justify-content:space-between;border-bottom:3px solid #064e3b;padding-bottom:12px;margin-bottom:18px}
      h1{margin:0;color:#064e3b;font-size:19px} .sub{color:#475569;font-size:11px;margin-top:4px}
      table{width:100%;border-collapse:collapse;margin-bottom:18px}
      th{background:#0f172a;color:#fff;padding:8px;text-align:left;font-size:11px}
      td{border-bottom:1px solid #e2e8f0;padding:8px} .r{text-align:right;font-variant-numeric:tabular-nums}
      .res{background:${metrics.grossResultAfterCharges >= 0 ? '#ecfdf5' : '#fff1f2'};font-weight:800;font-size:14px;color:${metrics.grossResultAfterCharges >= 0 ? '#065f46' : '#9f1239'}}
      @media print{button{display:none}}
    </style></head><body>
      <div class="hdr">
        <div>
          <h1>COMPTE D'EXPLOITATION & RÉSULTAT BRUT — ${escapeHtml(cfg.name)}</h1>
          <div class="sub">${escapeHtml(cfg.addressLine)} · Document interne confidentiel Direction</div>
        </div>
        <div style="text-align:right">
          <div><strong>Période :</strong> ${escapeHtml(periodLabel)}</div>
          <div>Édité le : ${new Date().toLocaleDateString('fr-FR')}</div>
        </div>
      </div>
      <table>
        <thead><tr><th>Poste comptable d'exploitation</th><th class="r">Montant (FCFA)</th><th class="r">% CA HT</th></tr></thead>
        <tbody>
          <tr><td><strong>+ Chiffre d'affaires facturé HT</strong> (${metrics.validInvoicesCount} facture(s) — ${metrics.activeQuotesCount} devis exclus)</td><td class="r"><strong>${formatFCFAPrint(metrics.caHT)}</strong></td><td class="r">100,0 %</td></tr>
          <tr><td>− Prix de revient des matériels / prestations vendus</td><td class="r">${formatFCFAPrint(metrics.cogsCost)}</td><td class="r">${metrics.caHT > 0 ? ((metrics.cogsCost / metrics.caHT) * 100).toFixed(1) : '0.0'} %</td></tr>
          <tr style="background:#f8fafc"><td><strong>= Marge Commerciale / Brute avant charges</strong></td><td class="r"><strong>${formatFCFAPrint(metrics.commercialMargin)}</strong></td><td class="r"><strong>${metrics.commercialMarginPct.toFixed(1)} %</strong></td></tr>
          ${metrics.expensesBreakdown
            .map(
              (e) =>
                `<tr><td style="padding-left:20px">− Charge : ${escapeHtml(e.category)}</td><td class="r">${formatFCFAPrint(e.amount)}</td><td class="r">${metrics.caHT > 0 ? ((e.amount / metrics.caHT) * 100).toFixed(1) : '0.0'} %</td></tr>`
            )
            .join('')}
          <tr><td><strong>= Total des charges d'exploitation</strong> (${expenses.length} opération(s))</td><td class="r"><strong>${formatFCFAPrint(metrics.totalExpenses)}</strong></td><td class="r">${metrics.caHT > 0 ? ((metrics.totalExpenses / metrics.caHT) * 100).toFixed(1) : '0.0'} %</td></tr>
          <tr class="res"><td>= RÉSULTAT BRUT APRÈS CHARGES</td><td class="r">${formatFCFAPrint(metrics.grossResultAfterCharges)}</td><td class="r">${metrics.netResultPct.toFixed(1)} %</td></tr>
        </tbody>
      </table>
      <div style="text-align:right"><button onclick="window.print()" style="padding:10px 18px;background:#064e3b;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:700">Imprimer / Enregistrer en PDF</button></div>
    </body></html>`);
    w.document.close();
  };

  const shareDocWhatsApp = (doc: WorkspaceItem, kind: 'quote' | 'invoice') => {
    const d = doc.data || {};
    const label = kind === 'quote' ? 'Devis Pro Forma' : 'Facture';
    const text = `Bonjour ${d.clientName || ''},\nVoici votre ${label} ${doc.code} (${cfg.name}) :\nObjet : ${doc.title}\nMontant TTC : ${formatFCFAPrint(d.totalTTC || 0)}\nStatut : ${doc.status}\nCordialement,\n${cfg.name} — Écosystème Magatte Niang`;
    const waPhone = normalizePhoneForWa(d.clientPhone || '');
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Draft invoice totals
  const draftHT = dLines.reduce(
    (s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
    0
  );
  const draftCost = dLines.reduce(
    (s, l) => s + (Number(l.qty) || 0) * (Number(l.unitCostFCFA) || 0),
    0
  );
  const draftMargin = draftHT - draftCost;
  const draftTVA = dApplyTva ? Math.round(draftHT * 0.18) : 0;
  const draftTTC = draftHT + draftTVA;

  const inputCls =
    'w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500';
  const labelCls = 'block text-[11px] font-semibold text-slate-300 mb-1';
  const modalInputCls =
    'w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500';
  const modalLabelCls = 'block text-[11px] font-semibold text-slate-300 mb-0.5';

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-bold shadow-2xl border ${
            toast.type === 'ok'
              ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
              : 'bg-rose-950 border-rose-500 text-rose-200'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header & Financial KPI Strip */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-sky-400" />
                {cfg.name} · Prix de Revient, Devis / Factures &amp; Résultat Brut
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.accentBadge}`}
              >
                {dbOfflineMode ? 'Sync Hybride' : 'PostgreSQL Actif'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">{cfg.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filtrer par période"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white"
            >
              <option value="all">Toutes les périodes</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={printProfitabilityReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Rapport Résultat PDF</span>
            </button>

            <button
              type="button"
              onClick={loadWorkspace}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300"
              title="Actualiser"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 6 Financial KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              Devis en cours (Hors CA)
            </div>
            <div className="text-base font-extrabold text-amber-300 mt-1 font-mono">
              {formatFCFA(metrics.quotesPipelineTTC)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {metrics.activeQuotesCount} devis · {metrics.lostQuotesCount} sans suite
            </div>
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              CA Facturé HT ({metrics.validInvoicesCount})
            </div>
            <div className="text-base font-extrabold text-white mt-1 font-mono">
              {formatFCFA(metrics.caHT)}
            </div>
            <div className="text-[10px] text-emerald-400 mt-0.5 font-mono">
              Encaissé : {formatFCFA(metrics.collectedTTC)}
            </div>
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              Coût de Revient Ventes
            </div>
            <div className="text-base font-extrabold text-slate-200 mt-1 font-mono">
              {formatFCFA(metrics.cogsCost)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {costItems.length} réf. chiffrées
            </div>
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              Marge Commerciale Brute
            </div>
            <div className="text-base font-extrabold text-sky-400 mt-1 font-mono">
              {formatFCFA(metrics.commercialMargin)}
            </div>
            <div className="text-[10px] text-sky-300/80 mt-0.5 font-mono">
              Taux : {metrics.commercialMarginPct.toFixed(1)} %
            </div>
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              Charges Exploitation
            </div>
            <div className="text-base font-extrabold text-rose-300 mt-1 font-mono">
              -{formatFCFA(metrics.totalExpenses)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {expenses.length} dépense(s) saisie(s)
            </div>
          </div>

          <div
            className={`rounded-xl p-3 border ${
              metrics.grossResultAfterCharges >= 0
                ? 'bg-emerald-950/40 border-emerald-500/40'
                : 'bg-rose-950/40 border-rose-500/40'
            }`}
          >
            <div className="text-[10px] font-mono uppercase text-slate-300 flex items-center justify-between">
              <span>Résultat Brut</span>
              {metrics.grossResultAfterCharges >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
              )}
            </div>
            <div
              className={`text-base font-black mt-1 font-mono ${
                metrics.grossResultAfterCharges >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatFCFA(metrics.grossResultAfterCharges)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
              Après toutes charges ({metrics.netResultPct.toFixed(1)} %)
            </div>
          </div>
        </div>

        {/* Navigation sub-tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'overview' as ProfitabilityView, label: 'Résultat Brut & Synthèse', icon: BarChart3 },
              {
                id: 'costs' as ProfitabilityView,
                label: 'Prix de Revient & Vente',
                icon: Calculator,
                badge: costItems.length,
              },
              {
                id: 'quotes' as ProfitabilityView,
                label: 'Devis (Séparés)',
                icon: FileCheck2,
                badge: quotes.length,
              },
              {
                id: 'invoices' as ProfitabilityView,
                label: 'Factures (Ventes)',
                icon: Receipt,
                badge: invoices.length,
              },
              {
                id: 'expenses' as ProfitabilityView,
                label: 'Charges (Loyer, Courant, Repas...)',
                icon: Wallet,
                badge: expenses.length,
              },
            ].map((t) => {
              const Icon = t.icon;
              const active = view === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setView(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    active
                      ? cfg.accentBtn
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {t.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                        active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-950 text-slate-300'
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {view !== 'overview' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher dans cet onglet..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* Alert banner if any article is sold at or below cost */}
      {metrics.lossMakingArticles > 0 && (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              Alerte rentabilité : <strong>{metrics.lossMakingArticles} article(s)</strong> ont un
              prix de vente inférieur ou égal à leur prix de revient.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setView('costs')}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold"
          >
            Vérifier les prix
          </button>
        </div>
      )}

      {/* ==================== VIEW 1: OVERVIEW / RÉSULTAT BRUT ==================== */}
      {view === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Waterfall Income Statement */}
          <div className="lg:col-span-7 bg-slate-900/95 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Compte de Résultat Brut après Charges ({selectedMonth === 'all' ? 'Cumul' : formatMonthLabel(selectedMonth)})
                </h3>
                <p className="text-[11px] text-slate-400">
                  Seules les Factures confirmées entrent dans le CA. Les Devis non achetés en sont strictement exclus.
                </p>
              </div>
              <button
                type="button"
                onClick={printProfitabilityReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimer PDF
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-mono">
                  <tr>
                    <th className="p-3 text-left">Poste</th>
                    <th className="p-3 text-right">Montant</th>
                    <th className="p-3 text-right">% CA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  <tr className="bg-slate-950/40">
                    <td className="p-3 font-bold text-white">
                      + Chiffre d&apos;affaires Facturé HT ({metrics.validInvoicesCount} facture(s))
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-white">
                      {formatFCFA(metrics.caHT)}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-400">100,0 %</td>
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-300">
                      − Prix de revient des matériels / prestations facturés
                    </td>
                    <td className="p-3 text-right font-mono text-amber-300">
                      -{formatFCFA(metrics.cogsCost)}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-400">
                      {metrics.caHT > 0 ? ((metrics.cogsCost / metrics.caHT) * 100).toFixed(1) : '0.0'} %
                    </td>
                  </tr>
                  <tr className="bg-sky-950/30">
                    <td className="p-3 font-bold text-sky-300">
                      = Marge Commerciale / Brute avant charges
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-sky-300">
                      {formatFCFA(metrics.commercialMargin)}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-sky-300">
                      {metrics.commercialMarginPct.toFixed(1)} %
                    </td>
                  </tr>

                  {metrics.expensesBreakdown.map((exp) => (
                    <tr key={exp.category}>
                      <td className="py-2 px-3 pl-6 text-slate-300">
                        − {exp.category}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-rose-300">
                        -{formatFCFA(exp.amount)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-500">
                        {metrics.caHT > 0 ? ((exp.amount / metrics.caHT) * 100).toFixed(1) : '0.0'} %
                      </td>
                    </tr>
                  ))}

                  <tr className="bg-slate-950/60">
                    <td className="p-3 font-bold text-rose-300">
                      = Total des Charges d&apos;Exploitation ({expenses.length})
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-rose-300">
                      -{formatFCFA(metrics.totalExpenses)}
                    </td>
                    <td className="p-3 text-right font-mono text-rose-300">
                      {metrics.caHT > 0 ? ((metrics.totalExpenses / metrics.caHT) * 100).toFixed(1) : '0.0'} %
                    </td>
                  </tr>

                  <tr
                    className={
                      metrics.grossResultAfterCharges >= 0
                        ? 'bg-emerald-950/50 text-emerald-300'
                        : 'bg-rose-950/50 text-rose-300'
                    }
                  >
                    <td className="p-3.5 font-black text-sm">
                      = RÉSULTAT BRUT APRÈS CHARGES
                    </td>
                    <td className="p-3.5 text-right font-mono font-black text-sm">
                      {formatFCFA(metrics.grossResultAfterCharges)}
                    </td>
                    <td className="p-3.5 text-right font-mono font-black">
                      {metrics.netResultPct.toFixed(1)} %
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Panel: Quick Actions & Intelligent Diagnostics */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Actions rapides &amp; Pilotage
              </h3>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => openCostModal()}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-sky-500 text-left"
                >
                  <div className="font-bold text-sky-400">+ Prix de revient</div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    Article, coût &amp; prix vente
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openDocModal('quote')}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500 text-left"
                >
                  <div className="font-bold text-amber-400">+ Nouveau Devis</div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    Pro forma hors CA
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openDocModal('invoice')}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500 text-left"
                >
                  <div className="font-bold text-emerald-400">+ Nouvelle Facture</div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    Vente ferme encaissable
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openExpenseModal()}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-500 text-left"
                >
                  <div className="font-bold text-rose-400">+ Saisir une Charge</div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    Loyer, courant, repas...
                  </div>
                </button>
              </div>

              {unimportedCatalogCount > 0 && (
                <div className="p-3 rounded-xl bg-sky-950/40 border border-sky-500/30 flex items-center justify-between gap-2 text-xs">
                  <span className="text-sky-200">
                    <strong>{unimportedCatalogCount}</strong> article(s) du catalogue disponibles sans prix de revient défini.
                  </span>
                  <button
                    type="button"
                    onClick={handleImportCatalogItems}
                    disabled={importingCatalog}
                    className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold shrink-0"
                  >
                    {importingCatalog ? 'Import...' : 'Importer'}
                  </button>
                </div>
              )}
            </div>

            <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-extrabold text-white">
                Seuil de Rentabilité &amp; Trésorerie
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">CA minimum pour couvrir les charges :</span>
                  <span className="font-mono font-bold text-white">
                    {metrics.breakEvenCA > 0 ? formatFCFA(metrics.breakEvenCA) : '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">Total Facturé TTC :</span>
                  <span className="font-mono font-bold text-white">{formatFCFA(metrics.caTTC)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">Déjà encaissé :</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {formatFCFA(metrics.collectedTTC)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-400">Reste à recouvrer clients :</span>
                  <span className="font-mono font-bold text-amber-300">
                    {formatFCFA(metrics.dueTTC)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VIEW 2: PRIX DE REVIENT & PRIX DE VENTE ==================== */}
      {view === 'costs' && (
        <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Grille Prix de Revient &amp; Prix de Vente — {cfg.name}
              </h3>
              <p className="text-xs text-slate-400">
                Décomposez chaque matériel ({cfg.baseCostLabel} + {cfg.logisticsCostLabel} + {cfg.extraCostLabel}) face au prix de vente HT.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {unimportedCatalogCount > 0 && (
                <button
                  type="button"
                  onClick={handleImportCatalogItems}
                  disabled={importingCatalog}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-500/40 text-xs font-bold text-sky-300"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {importingCatalog
                      ? 'Import...'
                      : `Importer ${unimportedCatalogCount} réf. catalogue`}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openCostModal()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter un matériel / tarif</span>
              </button>
            </div>
          </div>

          {filterList(costItems).length === 0 ? (
            <div className="py-12 text-center space-y-3 border border-dashed border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400">
                Aucun prix de revient enregistré pour {cfg.name}.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {unimportedCatalogCount > 0 && (
                  <button
                    type="button"
                    onClick={handleImportCatalogItems}
                    disabled={importingCatalog}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 text-sky-300 border border-sky-500/40 text-xs font-bold"
                  >
                    <Download className="w-4 h-4" />
                    Importer depuis le catalogue ({unimportedCatalogCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openCostModal()}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
                >
                  <Plus className="w-4 h-4" /> Créer le premier article
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-mono">
                  <tr>
                    <th className="p-3">Réf</th>
                    <th className="p-3">Matériel / Prestation</th>
                    <th className="p-3 text-right">Achat / Base</th>
                    <th className="p-3 text-right">Approche / Log.</th>
                    <th className="p-3 text-right">Frais / Casse</th>
                    <th className="p-3 text-right">{cfg.unitCostTitle}</th>
                    <th className="p-3 text-right">{cfg.sellingTitle}</th>
                    <th className="p-3 text-right">Marge Unitaire</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filterList(costItems).map((c) => {
                    const base = Number(c.data?.baseCostFCFA) || 0;
                    const log = Number(c.data?.logisticsCostFCFA) || 0;
                    const ext = Number(c.data?.extraCostFCFA) || 0;
                    const unitCost =
                      c.data?.unitCostFCFA !== undefined
                        ? Number(c.data.unitCostFCFA) || 0
                        : base + log + ext;
                    const pv = Number(c.data?.sellingPriceFCFA) || 0;
                    const margin = pv - unitCost;
                    const marginPct = pv > 0 ? (margin / pv) * 100 : 0;
                    const catMatch = catalogItems.find(
                      (cat) =>
                        cat.externalId === c.data?.externalId ||
                        cat.ref.toUpperCase() === (c.code || '').toUpperCase()
                    );
                    const needsSync =
                      Boolean(onSyncCatalogPrice && catMatch) &&
                      Math.round(catMatch!.sellingPriceFCFA) !== Math.round(pv);

                    return (
                      <tr key={c.id} className="hover:bg-slate-800/40">
                        <td className="p-3 font-mono text-sky-400 whitespace-nowrap">{c.code}</td>
                        <td className="p-3">
                          <div className="font-bold text-white">{c.title}</div>
                          <div className="text-[11px] text-slate-400">
                            {c.data?.family || 'Général'} · /{c.data?.unit || cfg.units[0]}
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono text-slate-300">
                          {formatFCFA(base)}
                        </td>
                        <td className="p-3 text-right font-mono text-slate-300">
                          {formatFCFA(log)}
                        </td>
                        <td className="p-3 text-right font-mono text-slate-300">
                          {formatFCFA(ext)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-amber-300">
                          {formatFCFA(unitCost)}
                        </td>
                        <td className="p-3 text-right font-mono font-extrabold text-white">
                          {formatFCFA(pv)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold">
                          <span
                            className={
                              margin > 0
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }
                          >
                            {formatFCFA(margin)} ({marginPct.toFixed(0)} %)
                          </span>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          {needsSync && (
                            <button
                              type="button"
                              onClick={() => handleSyncPriceToPublic(c)}
                              disabled={syncingId === c.id}
                              className="px-2 py-1 rounded bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold mr-1.5"
                              title="Appliquer ce prix de vente sur le catalogue public"
                            >
                              {syncingId === c.id ? '...' : 'Sync Public'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openCostModal(c)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300 mr-1"
                            title="Modifier"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 3: DEVIS (STRICTEMENT SÉPARÉS) ==================== */}
      {view === 'quotes' && (
        <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Devis / Pro Forma — {cfg.name} (Séparés des Factures)
              </h3>
              <p className="text-xs text-slate-400">
                Un devis reste hors chiffre d&apos;affaires tant que le client n&apos;a pas confirmé l&apos;achat. Convertissez-le en Facture en 1 clic dès validation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openDocModal('quote')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
            >
              <Plus className="w-4 h-4" />
              <span>Créer un Devis</span>
            </button>
          </div>

          {filterList(quotes).length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400">Aucun devis pour cette période.</p>
              <button
                type="button"
                onClick={() => openDocModal('quote')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
              >
                <Plus className="w-4 h-4" /> Nouveau Devis
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-mono">
                  <tr>
                    <th className="p-3">N° Devis</th>
                    <th className="p-3">Client &amp; Date</th>
                    <th className="p-3">Objet</th>
                    <th className="p-3 text-right">Coût Est.</th>
                    <th className="p-3 text-right">Marge Prév.</th>
                    <th className="p-3 text-right">Total TTC</th>
                    <th className="p-3">Statut</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filterList(quotes).map((q) => {
                    const lines: ProfitabilityLine[] = Array.isArray(q.data?.lines)
                      ? q.data.lines
                      : [];
                    const ht = Number(q.data?.subtotalHT) || 0;
                    const cost =
                      q.data?.totalCostHT !== undefined
                        ? Number(q.data.totalCostHT) || 0
                        : lines.reduce(
                            (s, l) => s + (Number(l.qty) || 0) * resolveLineUnitCost(l),
                            0
                          );
                    const margin = ht - cost;
                    const converted = q.status === 'Converti en Facture';
                    const lost = String(q.status || '').startsWith('Sans suite');

                    return (
                      <tr key={q.id} className="hover:bg-slate-800/40">
                        <td className="p-3 font-mono text-amber-300 font-bold whitespace-nowrap">
                          {q.code}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-white">{q.data?.clientName || '—'}</div>
                          <div className="text-[11px] text-slate-400">
                            {q.data?.docDate || new Date(q.createdAt).toLocaleDateString('fr-FR')}
                            {q.data?.clientPhone ? ` · ${q.data.clientPhone}` : ''}
                          </div>
                        </td>
                        <td className="p-3 text-slate-200 max-w-xs truncate">{q.title}</td>
                        <td className="p-3 text-right font-mono text-slate-400">
                          {formatFCFA(cost)}
                        </td>
                        <td className="p-3 text-right font-mono text-sky-300">
                          {formatFCFA(margin)}
                        </td>
                        <td className="p-3 text-right font-mono font-extrabold text-white whitespace-nowrap">
                          {formatFCFA(q.data?.totalTTC || 0)}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              converted
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                : lost
                                ? 'bg-slate-800 border-slate-700 text-slate-400'
                                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                            }`}
                          >
                            {q.status}
                          </span>
                          {q.data?.convertedInvoiceCode && (
                            <div className="text-[10px] font-mono text-emerald-400 mt-0.5">
                              → {q.data.convertedInvoiceCode}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          {!converted && (
                            <button
                              type="button"
                              onClick={() => handleConvertQuoteToInvoice(q)}
                              disabled={saving}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold mr-1"
                              title="Le client achète → Créer la Facture ferme"
                            >
                              <ArrowRightCircle className="w-3 h-3" />
                              <span>Facturer</span>
                            </button>
                          )}
                          {!converted && !lost && (
                            <button
                              type="button"
                              onClick={() => handleMarkQuoteLost(q)}
                              disabled={saving}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 mr-1"
                              title="Client n'a pas acheté (Sans suite)"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => shareDocWhatsApp(q, 'quote')}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/30 text-emerald-300 mr-1"
                            title="Partager par WhatsApp"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => printClientDocument(q, 'quote')}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-600/30 text-sky-300 mr-1"
                            title="Imprimer Devis PDF (sans prix de revient)"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocModal('quote', q)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300 mr-1"
                            title="Modifier"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(q)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 4: FACTURES (VENTES FERMES) ==================== */}
      {view === 'invoices' && (
        <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Factures Fermes — {cfg.name} (Comptabilisées dans le Résultat Brut)
              </h3>
              <p className="text-xs text-slate-400">
                Suivi des ventes confirmées, prix de revient imputé, marge commerciale dégagée et paiements clients.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openDocModal('invoice')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
            >
              <Plus className="w-4 h-4" />
              <span>Créer une Facture</span>
            </button>
          </div>

          {filterList(invoices).length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400">Aucune facture émise pour cette période.</p>
              <button
                type="button"
                onClick={() => openDocModal('invoice')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
              >
                <Plus className="w-4 h-4" /> Nouvelle Facture
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-mono">
                  <tr>
                    <th className="p-3">N° Facture</th>
                    <th className="p-3">Client &amp; Date</th>
                    <th className="p-3 text-right">CA HT</th>
                    <th className="p-3 text-right">Coût Revient</th>
                    <th className="p-3 text-right">Marge Brute</th>
                    <th className="p-3 text-right">Total TTC</th>
                    <th className="p-3">Statut / Réglé</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filterList(invoices).map((inv) => {
                    const lines: ProfitabilityLine[] = Array.isArray(inv.data?.lines)
                      ? inv.data.lines
                      : [];
                    const ht = Number(inv.data?.subtotalHT) || 0;
                    const ttc = Number(inv.data?.totalTTC) || 0;
                    const cost =
                      inv.data?.totalCostHT !== undefined
                        ? Number(inv.data.totalCostHT) || 0
                        : lines.reduce(
                            (s, l) => s + (Number(l.qty) || 0) * resolveLineUnitCost(l),
                            0
                          );
                    const margin = ht - cost;
                    const paid =
                      inv.status === 'Payée' && inv.data?.amountPaidFCFA === undefined
                        ? ttc
                        : Number(inv.data?.amountPaidFCFA) || 0;

                    return (
                      <tr key={inv.id} className="hover:bg-slate-800/40">
                        <td className="p-3 font-mono text-emerald-400 font-bold whitespace-nowrap">
                          {inv.code}
                          {inv.data?.sourceQuoteCode && (
                            <div className="text-[10px] text-slate-500">
                              Devis {inv.data.sourceQuoteCode}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-white">{inv.data?.clientName || '—'}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                            {inv.title}
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono text-slate-200">
                          {formatFCFA(ht)}
                        </td>
                        <td className="p-3 text-right font-mono text-amber-300">
                          {formatFCFA(cost)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-sky-400">
                          {formatFCFA(margin)}
                        </td>
                        <td className="p-3 text-right font-mono font-extrabold text-white whitespace-nowrap">
                          {formatFCFA(ttc)}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              inv.status === 'Payée'
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                : inv.status === 'Annulée'
                                ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                            }`}
                          >
                            {inv.status}
                          </span>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            Payé : {formatFCFA(paid)}
                          </div>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => shareDocWhatsApp(inv, 'invoice')}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/30 text-emerald-300 mr-1"
                            title="Partager par WhatsApp"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const lines = Array.isArray(inv.data?.lines) ? inv.data.lines : [];
                              const bsNum = (inv.code || 'FAC').replace(/^FAC/i, 'BS');
                              const dateStr = new Date().toLocaleDateString('fr-FR');
                              const rowsHtml = lines
                                .map(
                                  (ln: any, i: number) =>
                                    `<tr><td style="padding:8px;border:1px solid #cbd5e1;text-align:center">${i + 1}</td><td style="padding:8px;border:1px solid #cbd5e1">${String(ln.description || '')}</td><td style="padding:8px;border:1px solid #cbd5e1;text-align:center;font-weight:700">${Number(ln.qty) || 0}</td><td style="padding:8px;border:1px solid #cbd5e1;text-align:center">${String(ln.unit || 'unité')}</td><td style="padding:8px;border:1px solid #cbd5e1"></td></tr>`
                                )
                                .join('');
                              const win = window.open('', '_blank', 'width=900,height=720');
                              if (!win) return;
                              win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"/><title>Bon de sortie ${bsNum}</title></head><body style="font-family:Segoe UI,Arial,sans-serif;color:#0f172a;padding:32px;max-width:820px;margin:0 auto">
                                <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0b5d3b;padding-bottom:14px;margin-bottom:20px">
                                  <div><h1 style="margin:0;font-size:20px;color:#0b5d3b">${cfg.legalHeader}</h1><p style="margin:4px 0 0;font-size:12px;color:#475569">${cfg.addressLine}<br/>${cfg.phoneLine}</p></div>
                                  <div style="text-align:right"><div style="font-size:18px;font-weight:800;color:#0f172a">BON DE SORTIE / LIVRAISON</div><div style="font-size:13px;font-weight:700;color:#0b5d3b;margin-top:4px">N° ${bsNum}</div><div style="font-size:12px;color:#475569">Réf. facture : ${inv.code || ''} · Date : ${dateStr}</div></div>
                                </div>
                                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px;margin-bottom:18px;font-size:13px">
                                  <strong>Client :</strong> ${String(inv.data?.clientName || inv.title || '')} &nbsp;|&nbsp; <strong>Téléphone :</strong> ${String(inv.data?.clientPhone || '—')} &nbsp;|&nbsp; <strong>Chantier / Adresse :</strong> ${String(inv.data?.clientAddress || 'Dakar')}
                                </div>
                                <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:24px">
                                  <thead><tr style="background:#0f172a;color:#fff"><th style="padding:9px;border:1px solid #0f172a">#</th><th style="padding:9px;border:1px solid #0f172a;text-align:left">Désignation (Briques, Hourdis, Pavés, Matériaux...)</th><th style="padding:9px;border:1px solid #0f172a">Quantité livrée</th><th style="padding:9px;border:1px solid #0f172a">Unité</th><th style="padding:9px;border:1px solid #0f172a">Observations</th></tr></thead>
                                  <tbody>${rowsHtml || '<tr><td colspan="5" style="padding:12px;text-align:center;border:1px solid #cbd5e1">Aucune ligne</td></tr>'}</tbody>
                                </table>
                                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-top:28px;font-size:12px">
                                  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;min-height:86px"><strong>Responsable Stock / Magasinier</strong><br/><span style="color:#64748b">Nom &amp; signature</span></div>
                                  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;min-height:86px"><strong>Chauffeur / Véhicule</strong><br/><span style="color:#64748b">Immatriculation &amp; visa</span></div>
                                  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;min-height:86px"><strong>Client / Réceptionnaire</strong><br/><span style="color:#64748b">Bon pour réception conforme</span></div>
                                </div>
                                <div style="margin-top:24px;text-align:right"><button onclick="window.print()" style="padding:10px 18px;background:#0b5d3b;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer">Imprimer le Bon de sortie</button></div>
                              </body></html>`);
                              win.document.close();
                            }}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300 mr-1"
                            title="Imprimer Bon de sortie client (après livraison)"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => printClientDocument(inv, 'invoice')}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-600/30 text-sky-300 mr-1"
                            title="Imprimer Facture PDF (sans prix de revient)"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocModal('invoice', inv)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300 mr-1"
                            title="Modifier"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(inv)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 5: CHARGES D'EXPLOITATION ==================== */}
      {view === 'expenses' && (
        <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Charges d&apos;Exploitation — {cfg.name}
              </h3>
              <p className="text-xs text-slate-400">
                Enregistrez location, courant/électricité, repas, eau, carburant, salaires et toute autre dépense à préciser.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {cfg.quickExpensePresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => openExpenseModal(preset.category)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200"
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => openExpenseModal()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter une charge</span>
              </button>
            </div>
          </div>

          {filterList(expenses).length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400">
                Aucune charge saisie pour cette période (Location, Électricité, Repas, Autres).
              </p>
              <button
                type="button"
                onClick={() => openExpenseModal()}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
              >
                <Plus className="w-4 h-4" /> Saisir une première charge
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-mono">
                  <tr>
                    <th className="p-3">Date / Réf</th>
                    <th className="p-3">Catégorie</th>
                    <th className="p-3">Précision / Libellé</th>
                    <th className="p-3">Mode &amp; Bénéficiaire</th>
                    <th className="p-3 text-right">Montant</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filterList(expenses).map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-800/40">
                      <td className="p-3 whitespace-nowrap">
                        <div className="font-mono text-rose-300 font-bold">{exp.code}</div>
                        <div className="text-[11px] text-slate-400">
                          {exp.data?.expenseDate || new Date(exp.createdAt).toLocaleDateString('fr-FR')}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[11px] font-semibold">
                          {exp.data?.category || 'Charge'}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-white">
                          {exp.data?.customLabel || exp.title}
                        </div>
                        {exp.data?.notes && (
                          <div className="text-[11px] text-slate-400">{exp.data.notes}</div>
                        )}
                      </td>
                      <td className="p-3 text-slate-300">
                        <div>{exp.data?.paymentMethod || 'Espèces'}</div>
                        <div className="text-[11px] text-slate-500">{exp.data?.vendor || ''}</div>
                      </td>
                      <td className="p-3 text-right font-mono font-extrabold text-rose-300 whitespace-nowrap">
                        -{formatFCFA(exp.data?.amountFCFA || 0)}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openExpenseModal(undefined, exp)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300 mr-1"
                          title="Modifier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(exp)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: PRIX DE REVIENT & VENTE ==================== */}
      <AdminCompactModal
        open={costModalOpen}
        onClose={() => setCostModalOpen(false)}
        size="md"
        title={
          editingCost
            ? 'Modifier le matériel / tarif'
            : 'Nouveau matériel — Prix de revient & Prix de vente'
        }
      >
        <form onSubmit={handleSaveCostItem} className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className={modalLabelCls}>Référence</label>
              <input
                value={cCode}
                onChange={(e) => setCCode(e.target.value)}
                className={modalInputCls}
                placeholder="Auto ou P2M-..."
              />
            </div>
            <div className="sm:col-span-2">
              <label className={modalLabelCls}>Désignation exacte *</label>
              <input
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                required
                className={modalInputCls}
                placeholder="Ex. Carreau Porcelaine 60x60 / Mitigeur / Grue 50T..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className={modalLabelCls}>Famille / Catégorie</label>
              <select
                value={cFamily}
                onChange={(e) => setCFamily(e.target.value)}
                className={modalInputCls}
              >
                {cfg.families.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={modalLabelCls}>Unité</label>
              <select
                value={cUnit}
                onChange={(e) => setCUnit(e.target.value)}
                className={modalInputCls}
              >
                {cfg.units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-amber-400 font-bold">
              Décomposition du Prix de Revient Unitaire
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className={modalLabelCls}>{cfg.baseCostLabel} (FCFA)</label>
                <input
                  type="number"
                  min={0}
                  value={cBaseCost}
                  onChange={(e) => setCBaseCost(Number(e.target.value) || 0)}
                  className={`${modalInputCls} font-mono`}
                />
              </div>
              <div>
                <label className={modalLabelCls}>{cfg.logisticsCostLabel} (FCFA)</label>
                <input
                  type="number"
                  min={0}
                  value={cLogisticsCost}
                  onChange={(e) => setCLogisticsCost(Number(e.target.value) || 0)}
                  className={`${modalInputCls} font-mono`}
                />
              </div>
              <div>
                <label className={modalLabelCls}>{cfg.extraCostLabel} (FCFA)</label>
                <input
                  type="number"
                  min={0}
                  value={cExtraCost}
                  onChange={(e) => setCExtraCost(Number(e.target.value) || 0)}
                  className={`${modalInputCls} font-mono`}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
            <div>
              <label className={modalLabelCls}>{cfg.sellingTitle} (FCFA) *</label>
              <input
                type="number"
                min={0}
                required
                value={cSellingPrice}
                onChange={(e) => setCSellingPrice(Number(e.target.value) || 0)}
                className={`${modalInputCls} font-mono font-bold`}
              />
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs space-y-0.5">
              <div className="flex justify-between">
                <span className="text-slate-400">{cfg.unitCostTitle} :</span>
                <span className="font-mono font-bold text-amber-300">
                  {formatFCFA(cBaseCost + cLogisticsCost + cExtraCost)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Marge unitaire :</span>
                <span
                  className={`font-mono font-extrabold ${
                    cSellingPrice - (cBaseCost + cLogisticsCost + cExtraCost) > 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {formatFCFA(cSellingPrice - (cBaseCost + cLogisticsCost + cExtraCost))}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className={modalLabelCls}>Notes / Fournisseur / Observation</label>
            <input
              value={cNotes}
              onChange={(e) => setCNotes(e.target.value)}
              className={modalInputCls}
              placeholder="Optionnel"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2.5 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setCostModalOpen(false)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </AdminCompactModal>

      {/* ==================== MODAL: DEVIS OU FACTURE (SÉPARÉS) ==================== */}
      <AdminCompactModal
        open={Boolean(docModalType)}
        onClose={() => setDocModalType(null)}
        size="lg"
        title={
          docModalType
            ? `${editingDoc ? 'Modifier' : 'Créer'} — ${
                docModalType === 'quote'
                  ? 'DEVIS / PRO FORMA (Séparé des Factures)'
                  : 'FACTURE FERME (Comptabilisée dans le Résultat)'
              }`
            : ''
        }
      >
        {docModalType && (
          <form onSubmit={handleSaveDoc} className="space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className={modalLabelCls}>Numéro (auto si vide)</label>
                <input
                  value={dCode}
                  onChange={(e) => setDCode(e.target.value)}
                  className={modalInputCls}
                  placeholder="Auto"
                />
              </div>
              <div>
                <label className={modalLabelCls}>Date</label>
                <input
                  type="date"
                  value={dDate}
                  onChange={(e) => setDDate(e.target.value)}
                  className={modalInputCls}
                />
              </div>
              <div>
                <label className={modalLabelCls}>Statut</label>
                <select
                  value={dStatus}
                  onChange={(e) => setDStatus(e.target.value)}
                  className={modalInputCls}
                >
                  {docModalType === 'quote'
                    ? [
                        'En attente',
                        'Envoyé',
                        'Accepté',
                        "Sans suite (Client n'a pas acheté)",
                        'Converti en Facture',
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))
                    : ['Émise / À régler', 'Partielle', 'Payée', 'Annulée'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                </select>
              </div>
              <div>
                <label className={modalLabelCls}>Client *</label>
                <input
                  value={dClientName}
                  onChange={(e) => setDClientName(e.target.value)}
                  required
                  list={`prof-clients-${entityId}`}
                  className={modalInputCls}
                  placeholder="Nom client"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <label className={modalLabelCls}>
                  Objet du {docModalType === 'quote' ? 'devis' : 'facture'}
                </label>
                <input
                  value={dTitle}
                  onChange={(e) => setDTitle(e.target.value)}
                  className={modalInputCls}
                  placeholder="Ex. Fourniture carreaux & robinetterie villa Almadies"
                />
              </div>
              <div>
                <label className={modalLabelCls}>Téléphone / WhatsApp client</label>
                <input
                  value={dClientPhone}
                  onChange={(e) => setDClientPhone(e.target.value)}
                  className={modalInputCls}
                  placeholder="+221 77 ..."
                />
              </div>
            </div>

            {docModalType === 'invoice' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className={modalLabelCls}>Mode de règlement</label>
                  <select
                    value={dPaymentMethod}
                    onChange={(e) => setDPaymentMethod(e.target.value)}
                    className={modalInputCls}
                  >
                    {['Virement bancaire', 'Wave Business', 'Orange Money', 'Chèque', 'Espèces'].map(
                      (m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className={modalLabelCls}>Montant encaissé (FCFA)</label>
                  <input
                    type="number"
                    min={0}
                    value={dStatus === 'Payée' ? draftTTC : dAmountPaid}
                    onChange={(e) => setDAmountPaid(Number(e.target.value) || 0)}
                    disabled={dStatus === 'Payée'}
                    className={`${modalInputCls} font-mono`}
                  />
                </div>
              </div>
            )}

            {/* Lines with Quick Article Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className={modalLabelCls}>
                  Lignes matériels / prestations (prix de revient 100 % interne)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDLines((prev) => [
                      ...prev,
                      { description: '', qty: 1, unit: cfg.units[0], unitCostFCFA: 0, unitPrice: 0 },
                    ])
                  }
                  className="text-xs font-bold text-sky-400 hover:text-sky-300"
                >
                  + Ajouter une ligne
                </button>
              </div>

              {dLines.map((line, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950/70 border border-slate-800 rounded-xl p-2 space-y-1.5"
                >
                  {unifiedArticles.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        Pré-remplir :
                      </span>
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) applyArticleToLine(idx, e.target.value);
                        }}
                        className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-sky-300"
                      >
                        <option value="">
                          — Sélectionner un article ({unifiedArticles.length} dispo.) —
                        </option>
                        {unifiedArticles.map((art) => (
                          <option key={art.key} value={art.key}>
                            {art.ref ? `[${art.ref}] ` : ''}
                            {art.name} — Vente: {formatFCFA(art.sellingPriceFCFA)} / Revient:{' '}
                            {formatFCFA(art.unitCostFCFA)} ({art.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-12 gap-1.5 items-center">
                    <div className="col-span-12 sm:col-span-4">
                      <input
                        value={line.description}
                        onChange={(e) =>
                          setDLines((prev) =>
                            prev.map((l, i) => (i === idx ? { ...l, description: e.target.value } : l))
                          )
                        }
                        placeholder="Désignation *"
                        className={modalInputCls}
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <input
                        type="number"
                        min={0.01}
                        step="any"
                        value={line.qty}
                        onChange={(e) =>
                          setDLines((prev) =>
                            prev.map((l, i) =>
                              i === idx ? { ...l, qty: Number(e.target.value) || 0 } : l
                            )
                          )
                        }
                        placeholder="Qté"
                        title="Quantité"
                        className={`${modalInputCls} font-mono`}
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-1">
                      <input
                        value={line.unit}
                        onChange={(e) =>
                          setDLines((prev) =>
                            prev.map((l, i) => (i === idx ? { ...l, unit: e.target.value } : l))
                          )
                        }
                        placeholder="Unité"
                        className={modalInputCls}
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <input
                        type="number"
                        min={0}
                        value={line.unitCostFCFA}
                        onChange={(e) =>
                          setDLines((prev) =>
                            prev.map((l, i) =>
                              i === idx ? { ...l, unitCostFCFA: Number(e.target.value) || 0 } : l
                            )
                          )
                        }
                        placeholder="Revient U."
                        title="Prix de revient unitaire (confidentiel interne)"
                        className={`${modalInputCls} font-mono border-amber-500/40 text-amber-200`}
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <input
                        type="number"
                        min={0}
                        value={line.unitPrice}
                        onChange={(e) =>
                          setDLines((prev) =>
                            prev.map((l, i) =>
                              i === idx ? { ...l, unitPrice: Number(e.target.value) || 0 } : l
                            )
                          )
                        }
                        placeholder="Vente HT"
                        title="Prix de vente unitaire HT"
                        className={`${modalInputCls} font-mono`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDLines((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                        )
                      }
                      className="col-span-12 sm:col-span-1 p-1.5 text-rose-400 hover:text-rose-300 flex justify-center"
                      title="Retirer la ligne"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className={modalLabelCls}>Notes / Conditions (visibles sur le document client)</label>
              <textarea
                rows={2}
                value={dNotes}
                onChange={(e) => setDNotes(e.target.value)}
                className={modalInputCls}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-xl p-2.5">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dApplyTva}
                    onChange={(e) => setDApplyTva(e.target.checked)}
                  />
                  {dApplyTva ? 'Avec TVA 18 % (TTC)' : 'Sans TVA 0 % (Hors Taxe)'}
                </label>
                {docModalType === 'invoice' && (
                  <label className="inline-flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dIsReceipt}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setDIsReceipt(checked);
                        if (checked) setDApplyTva(false);
                      }}
                    />
                    Reçu de paiement (Hors Taxe)
                  </label>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <div className="text-[10px] text-amber-400 font-mono">COÛT REVIENT</div>
                  <div className="font-mono font-bold text-amber-300">{formatFCFA(draftCost)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-sky-400 font-mono">MARGE HT</div>
                  <div
                    className={`font-mono font-bold ${
                      draftMargin >= 0 ? 'text-sky-300' : 'text-rose-400'
                    }`}
                  >
                    {formatFCFA(draftMargin)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">
                    HT : {formatFCFA(draftHT)} {dApplyTva ? `· TVA : ${formatFCFA(draftTVA)}` : '· Sans TVA (HT)'}
                  </div>
                  <div className="text-sm font-black text-emerald-400 font-mono">
                    {dApplyTva ? 'Total TTC' : 'Total HT'} : {formatFCFA(draftTTC)}
                  </div>
                </div>
              </div>
            </div>

            <datalist id={`prof-clients-${entityId}`}>
              {clients.map((c) => (
                <option key={c.id} value={c.title} />
              ))}
            </datalist>

            <div className="flex justify-end gap-2 pt-2.5 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDocModalType(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        )}
      </AdminCompactModal>

      {/* ==================== MODAL: CHARGE D'EXPLOITATION ==================== */}
      <AdminCompactModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        size="sm"
        title={editingExpense ? 'Modifier la charge' : 'Nouvelle charge d’exploitation'}
      >
        <form onSubmit={handleSaveExpense} className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className={modalLabelCls}>Catégorie de charge *</label>
              <select
                value={eCategory}
                onChange={(e) => setECategory(e.target.value)}
                className={modalInputCls}
              >
                {cfg.expenseCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={modalLabelCls}>
                Préciser la charge {eCategory === 'Autre charge (à préciser)' ? '*' : '(détail)'}
              </label>
              <input
                value={eCustomLabel}
                onChange={(e) => setECustomLabel(e.target.value)}
                required={eCategory === 'Autre charge (à préciser)'}
                className={modalInputCls}
                placeholder="Ex. Woyofal showroom, Repas équipe..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className={modalLabelCls}>Montant (FCFA) *</label>
              <input
                type="number"
                min={1}
                required
                value={eAmount}
                onChange={(e) => setEAmount(Number(e.target.value) || 0)}
                className={`${modalInputCls} font-mono font-bold`}
              />
            </div>
            <div>
              <label className={modalLabelCls}>Date</label>
              <input
                type="date"
                value={eDate}
                onChange={(e) => setEDate(e.target.value)}
                className={modalInputCls}
              />
            </div>
            <div>
              <label className={modalLabelCls}>Mode de paiement</label>
              <select
                value={ePaymentMethod}
                onChange={(e) => setEPaymentMethod(e.target.value)}
                className={modalInputCls}
              >
                {['Espèces', 'Wave Business', 'Orange Money', 'Virement bancaire', 'Chèque'].map(
                  (m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className={modalLabelCls}>Fournisseur / Bénéficiaire</label>
              <input
                value={eVendor}
                onChange={(e) => setEVendor(e.target.value)}
                className={modalInputCls}
                placeholder="Ex. Senelec, Bailleur..."
              />
            </div>
            <div>
              <label className={modalLabelCls}>N° Reçu / Observations</label>
              <input
                value={eNotes}
                onChange={(e) => setENotes(e.target.value)}
                className={modalInputCls}
                placeholder="Facultatif"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2.5 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setExpenseModalOpen(false)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold ${cfg.accentBtn}`}
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Enregistrement...' : 'Enregistrer la charge'}
            </button>
          </div>
        </form>
      </AdminCompactModal>

      {/* ==================== MODAL: CONFIRM DELETE ==================== */}
      <AdminCompactModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        size="sm"
        title="Confirmer la suppression"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-xs text-slate-300">
              Supprimer définitivement <strong>« {deleteTarget.title} »</strong> ({deleteTarget.code}) ?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={saving}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
              >
                {saving ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        )}
      </AdminCompactModal>
    </div>
  );
}
