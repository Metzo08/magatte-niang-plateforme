'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { EntityInterconnectionBar } from '@/components/entity-admin/EntityInterconnectionBar';
import { UnifiedEntityCrudWorkspace } from '@/components/entity-admin/UnifiedEntityCrudWorkspace';
import {
  EntityProfitabilityWorkspace,
  type CatalogSeedItem,
  type ProfitabilityLine,
  type StockSyncAlertItem,
} from '@/components/entity-admin/EntityProfitabilityWorkspace';
import { ImageUploadField } from '@/components/entity-admin/ImageUploadField';
import { ConfirmDeleteModal } from '@/components/entity-admin/ConfirmDeleteModal';
import { AdminCompactModal } from '@/components/entity-admin/AdminCompactModal';
import {
  defaultAlertThreshold,
  extractP2mStock,
  type P2mStockKind,
} from '@/lib/p2mStock';
import {
  LayoutDashboard,
  Layers,
  ClipboardList,
  Users,
  Receipt,
  ShieldAlert,
  LogOut,
  ExternalLink,
  Plus,
  Edit3,
  Trash2,
  Check,
  RefreshCw,
  Calculator,
  FileCheck2,
  Wallet,
  AlertTriangle,
  PackagePlus,
} from 'lucide-react';

interface P2mProductRow {
  id: string;
  ref: string;
  name: string;
  category: string;
  subCategory: string;
  brand: string;
  dimensions: string;
  unit: string;
  indicativePriceFCFA: number;
  isPriceVisible: boolean;
  availability: string;
  leadTime: string;
  specs?: Record<string, any>;
}

interface P2mNeedRow {
  id: string;
  needNumber: string;
  clientName: string;
  company: string;
  phone: string;
  email: string;
  city: string;
  items: Array<{ sku?: string; name: string; qty: number; unit?: string; unitPrice?: number }>;
  status: string;
  createdAt: string;
}

interface P2mClientRow {
  id: string;
  code: string;
  identifier: string;
  fullName: string;
  company: string;
  phone: string;
  email: string;
  city: string;
}

interface P2mDocRow {
  id: string;
  docNumber: string;
  docType: string;
  clientName: string;
  clientPhone: string;
  totalTTC: number;
  amountPaidFCFA: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

interface P2mAuditRow {
  id: string;
  action: string;
  actor: string;
  ipAddress: string | null;
  createdAt: string;
}

type P2mTab =
  | 'dashboard'
  | 'profitability'
  | 'quotes'
  | 'invoices'
  | 'expenses'
  | 'catalogue'
  | 'needs'
  | 'clients'
  | 'security';

export function P2mAdminWorkspace({ onLogout }: { onLogout: () => void }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<P2mTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

  const [products, setProducts] = useState<P2mProductRow[]>([]);
  const [needs, setNeeds] = useState<P2mNeedRow[]>([]);
  const [clients, setClients] = useState<P2mClientRow[]>([]);
  const [docs, setDocs] = useState<P2mDocRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<P2mAuditRow[]>([]);
  const [managerName, setManagerName] = useState('Gestionnaire P2M Showroom');

  // Forms
  const [showProdForm, setShowProdForm] = useState(false);
  const [editingProd, setEditingProd] = useState<P2mProductRow | null>(null);
  const [prodForm, setProdForm] = useState({
    ref: '',
    name: '',
    category: 'Revêtements Sols & Murs',
    subCategory: 'Carrelage Grès Cérame',
    brand: 'P2M Sélection',
    dimensions: '60×60 cm',
    unit: 'm²',
    indicativePriceFCFA: 6000,
    isPriceVisible: true,
    availability: 'En stock',
    leadTime: 'Sous 48h',
    imageUrl: '',
    stockKind: 'carreaux_m2' as P2mStockKind,
    stockQty: 450,
    alertThreshold: 200,
  });
  const [restockBusyId, setRestockBusyId] = useState<string | null>(null);
  const [showAlertsModalBanner, setShowAlertsModalBanner] = useState(true);

  const [showClientForm, setShowClientForm] = useState(false);
  const [clientForm, setClientForm] = useState({
    identifier: '',
    fullName: '',
    company: '',
    phone: '',
    email: '',
    city: 'Dakar',
  });

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [deleteTarget, setDeleteTarget] = useState<P2mProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const notify = (msg: string, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 4000);
  };

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await fetch('/api/p2m/admin/workspace', { cache: 'no-store' });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = await res.json();
      if (data.manager?.displayName) setManagerName(data.manager.displayName);
      setProducts(data.products || []);
      setNeeds(data.needs || []);
      setClients(data.clients || []);
      setDocs(data.ordersInvoices || []);
      setAuditLogs(data.auditLogs || []);
    } catch {
      notify('Erreur synchronisation P2M.', true);
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingProd ? 'PUT' : 'POST';
      const body = editingProd ? { id: editingProd.id, ...prodForm } : prodForm;
      const res = await fetch('/api/p2m/admin/products', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur produit P2M');
      if (data.product) {
        setProducts((prev) =>
          editingProd
            ? prev.map((item) => (item.id === data.product.id ? data.product : item))
            : [data.product, ...prev]
        );
      }
      setShowProdForm(false);
      setEditingProd(null);
      await loadWorkspace();
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      await queryClient.invalidateQueries({ queryKey: ['product'] });
      notify('Catalogue & stocks P2M mis à jour et synchronisés sur /catalogue et /entites/p2m !');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur', true);
    }
  };

  const stockAlerts = useMemo(() => {
    const tiles: Array<P2mProductRow & { stockQty: number; alertThreshold: number; unitLabel: string }> = [];
    const accessories: Array<P2mProductRow & { stockQty: number; alertThreshold: number; unitLabel: string }> = [];
    for (const p of products) {
      const s = extractP2mStock(p);
      if (s.isAlert) {
        const entry = {
          ...p,
          stockQty: s.stockQty,
          alertThreshold: s.alertThreshold,
          unitLabel: s.unitLabel,
        };
        if (s.stockKind === 'carreaux_m2') tiles.push(entry);
        else accessories.push(entry);
      }
    }
    return { tiles, accessories, total: tiles.length + accessories.length };
  }, [products]);

  const handleAdjustStock = async (
    productId: string,
    mode: 'add' | 'set',
    qty: number
  ) => {
    setRestockBusyId(productId);
    try {
      const res = await fetch('/api/p2m/admin/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'adjust', productId, mode, qty }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur mise à jour stock');
      if (Array.isArray(data.products)) setProducts(data.products);
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      notify(
        mode === 'add'
          ? `Réapprovisionnement (+${qty}) enregistré en temps réel !`
          : `Stock mis à jour (${qty}).`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur stock', true);
    } finally {
      setRestockBusyId(null);
    }
  };

  const handleInvoiceStockSync = async (payload: {
    previousLines: ProfitabilityLine[];
    nextLines: ProfitabilityLine[];
    invoiceCode: string;
  }): Promise<{ triggeredAlerts?: StockSyncAlertItem[] } | void> => {
    try {
      const res = await fetch('/api/p2m/admin/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'syncInvoiceSale',
          ...payload,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (Array.isArray(data.products)) setProducts(data.products);
        await queryClient.invalidateQueries({ queryKey: ['products'] });
        await loadWorkspace();
        return { triggeredAlerts: data.triggeredAlerts || [] };
      }
    } catch {
      // Ne bloque pas la facturation si le stock est géré hors ligne
    }
  };

  const callP2mOp = async (entity: string, action: string, payload: Record<string, unknown>) => {
    const res = await fetch('/api/p2m/admin/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity, action, payload }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur opération P2M');
    return data;
  };

  const totalCA = docs.reduce((s, d) => s + (d.totalTTC || 0), 0);
  const totalPaid = docs.reduce((s, d) => s + (d.amountPaidFCFA || 0), 0);

  const p2mCatalogItems: CatalogSeedItem[] = products.map((p) => ({
    externalId: p.id,
    ref: p.ref,
    name: p.name,
    category: p.category,
    unit: p.unit || 'm²',
    sellingPriceFCFA: Number(p.indicativePriceFCFA) || 0,
  }));

  const syncP2mCatalogPrice = async (externalId: string, newSellingPrice: number) => {
    const prod = products.find((p) => p.id === externalId);
    if (!prod) return;
    const res = await fetch('/api/p2m/admin/products', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: prod.id, indicativePriceFCFA: newSellingPrice }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur synchronisation prix P2M');
    await loadWorkspace();
    await queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <EntityInterconnectionBar currentEntityId="p2m" />
      <header className="border-b border-slate-800 bg-slate-900/95 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">
              P2M SHOWROOM · Espace Gestionnaire Isolé
            </div>
            <div className="text-[11px] font-mono text-sky-400">
              {managerName} · Cloisonnement strict (Zéro accès SB-S Industrie / SB-S Logistik)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadWorkspace}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Actualiser</span>
          </button>
          <Link
            href="/catalogue"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-sky-300"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Catalogue public</span>
          </Link>
          <button
            type="button"
            onClick={async () => {
              await fetch('/api/p2m/auth/logout', { method: 'POST' });
              onLogout();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/20 border border-rose-500/30 text-xs text-rose-300 font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </header>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-xs font-bold shadow-2xl border ${
            toast.err
              ? 'bg-rose-950 border-rose-500 text-rose-200'
              : 'bg-emerald-950 border-emerald-500 text-emerald-200'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row">
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/60 p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
          {[
            { key: 'dashboard' as P2mTab, label: 'Tableau de bord', icon: LayoutDashboard },
            { key: 'profitability' as P2mTab, label: 'Prix de Revient & Résultat', icon: Calculator },
            { key: 'quotes' as P2mTab, label: 'Devis P2M (Séparés)', icon: FileCheck2 },
            { key: 'invoices' as P2mTab, label: 'Factures P2M (Ventes)', icon: Receipt, badge: docs.length },
            { key: 'expenses' as P2mTab, label: 'Charges & Résultat Brut', icon: Wallet },
            {
              key: 'catalogue' as P2mTab,
              label:
                stockAlerts.total > 0
                  ? `Catalogue & Stocks (${stockAlerts.total} alerte${stockAlerts.total > 1 ? 's' : ''})`
                  : 'Catalogue & Stocks P2M',
              icon: Layers,
              badge: products.length,
            },
            { key: 'needs' as P2mTab, label: 'Besoins P2M', icon: ClipboardList, badge: needs.length },
            { key: 'clients' as P2mTab, label: 'Clients P2M', icon: Users, badge: clients.length },
            { key: 'security' as P2mTab, label: 'Sécurité & Audit', icon: ShieldAlert },
          ].map((item) => {
            const IconComp = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                  active ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2">
                  <IconComp className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                      active ? 'bg-slate-950 text-sky-400' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5">
          {!loading && stockAlerts.total > 0 && showAlertsModalBanner && (
            <div className="bg-amber-950/60 border border-amber-500/50 rounded-2xl p-4 space-y-3 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-200 font-bold text-xs sm:text-sm">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                  <span>
                    ALERTES STOCK P2M ({stockAlerts.total} article{stockAlerts.total > 1 ? 's' : ''}) —
                    Réapprovisionnement requis !
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('catalogue')}
                    className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold"
                  >
                    Gérer le stock
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAlertsModalBanner(false)}
                    className="text-xs text-amber-300/80 hover:text-white px-2"
                  >
                    Masquer
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                {stockAlerts.tiles.length > 0 && (
                  <div className="bg-slate-950/80 border border-amber-500/30 rounded-xl p-3 space-y-2">
                    <div className="font-mono font-bold text-amber-300 text-[11px]">
                      CARREAUX &amp; FAÏENCES ≤ 200 m² — RAJOUTER DU STOCK ({stockAlerts.tiles.length})
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {stockAlerts.tiles.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/80 last:border-0"
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-sky-400 mr-1.5">{t.ref}</span>
                            <span className="font-semibold text-white truncate">{t.name}</span>
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px]">
                              {t.stockQty} m² restants (seuil {t.alertThreshold} m²)
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={restockBusyId === t.id}
                            onClick={() => handleAdjustStock(t.id, 'add', 250)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0"
                          >
                            <PackagePlus className="w-3 h-3" />
                            {restockBusyId === t.id ? '...' : '+250 m²'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {stockAlerts.accessories.length > 0 && (
                  <div className="bg-slate-950/80 border border-rose-500/30 rounded-xl p-3 space-y-2">
                    <div className="font-mono font-bold text-rose-300 text-[11px]">
                      ACCESSOIRES, ROBINETS, POIGNÉES &amp; SANITAIRES ≤ 10 PRODUITS — ACHETER ({stockAlerts.accessories.length})
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {stockAlerts.accessories.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/80 last:border-0"
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-sky-400 mr-1.5">{a.ref}</span>
                            <span className="font-semibold text-white truncate">{a.name}</span>
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px]">
                              {a.stockQty} restant(s) (seuil {a.alertThreshold})
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={restockBusyId === a.id}
                            onClick={() => handleAdjustStock(a.id, 'add', 20)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0"
                          >
                            <PackagePlus className="w-3 h-3" />
                            {restockBusyId === a.id ? '...' : '+20 produits'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          {loading ? (
            <div className="py-20 text-center text-sm text-slate-400">Chargement P2M...</div>
          ) : tab === 'dashboard' ? (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-white">Tableau de bord P2M Showroom</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="text-[11px] font-mono text-slate-400">RÉFÉRENCES CATALOGUE</div>
                  <div className="text-2xl font-bold text-sky-400 mt-1">{products.length}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="text-[11px] font-mono text-slate-400">BESOINS PANIER P2M</div>
                  <div className="text-2xl font-bold text-amber-400 mt-1">{needs.length}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="text-[11px] font-mono text-slate-400">DEVIS / FACTURES</div>
                  <div className="text-2xl font-bold text-white mt-1 font-mono">
                    {totalCA.toLocaleString('fr-FR')} F
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="text-[11px] font-mono text-slate-400">ENCAISSÉ P2M</div>
                  <div className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
                    {totalPaid.toLocaleString('fr-FR')} F
                  </div>
                  <div className="text-xs text-slate-400">CA Facturé (legacy)</div>
                </div>
              </div>
              <EntityProfitabilityWorkspace
                entityId="p2m"
                initialView="overview"
                catalogItems={p2mCatalogItems}
                onSyncCatalogPrice={syncP2mCatalogPrice}
                onInvoiceStockSync={handleInvoiceStockSync}
              />
              <UnifiedEntityCrudWorkspace entityId="p2m" />
            </div>
          ) : tab === 'profitability' ? (
            <EntityProfitabilityWorkspace
              entityId="p2m"
              initialView="costs"
              catalogItems={p2mCatalogItems}
              onSyncCatalogPrice={syncP2mCatalogPrice}
              onInvoiceStockSync={handleInvoiceStockSync}
            />
          ) : tab === 'quotes' ? (
            <EntityProfitabilityWorkspace
              entityId="p2m"
              initialView="quotes"
              catalogItems={p2mCatalogItems}
              onSyncCatalogPrice={syncP2mCatalogPrice}
              onInvoiceStockSync={handleInvoiceStockSync}
            />
          ) : tab === 'invoices' ? (
            <EntityProfitabilityWorkspace
              entityId="p2m"
              initialView="invoices"
              catalogItems={p2mCatalogItems}
              onSyncCatalogPrice={syncP2mCatalogPrice}
              onInvoiceStockSync={handleInvoiceStockSync}
            />
          ) : tab === 'expenses' ? (
            <EntityProfitabilityWorkspace
              entityId="p2m"
              initialView="expenses"
              catalogItems={p2mCatalogItems}
              onSyncCatalogPrice={syncP2mCatalogPrice}
              onInvoiceStockSync={handleInvoiceStockSync}
            />
          ) : tab === 'catalogue' ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Catalogue Carrelages, Marbres & Sanitaires P2M
                  </h2>
                  <p className="text-xs text-slate-400">
                    Synchronisé en direct avec `/catalogue` et `/entites/p2m`.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProd(null);
                    setProdForm({
                      ref: `P2M-${String(products.length + 1).padStart(3, '0')}`,
                      name: '',
                      category: 'Revêtements Sols & Murs',
                      subCategory: 'Carrelage Grès Cérame',
                      brand: 'P2M Sélection',
                      dimensions: '60×60 cm',
                      unit: 'm²',
                      indicativePriceFCFA: 6000,
                      isPriceVisible: true,
                      availability: 'En stock',
                      leadTime: 'Sous 48h',
                      imageUrl: '',
                      stockKind: 'carreaux_m2',
                      stockQty: 450,
                      alertThreshold: 200,
                    });
                    setShowProdForm((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs self-start"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter un produit P2M</span>
                </button>
              </div>

              <AdminCompactModal
                open={showProdForm}
                onClose={() => {
                  setShowProdForm(false);
                  setEditingProd(null);
                }}
                size="md"
                title={editingProd ? `Modifier ${editingProd.ref}` : 'Nouveau produit catalogue P2M'}
                subtitle="Synchronisé en direct avec /catalogue et /entites/p2m"
              >
                <form
                  onSubmit={handleSaveProduct}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs"
                >
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-mono text-sky-300 font-bold mb-1">
                      Bloc Showroom &amp; Règle de Stock Automatique
                    </label>
                    <select
                      value={
                        prodForm.subCategory.toLowerCase().includes('faïence') ||
                        prodForm.subCategory.toLowerCase().includes('mosa')
                          ? 'faience'
                          : prodForm.stockKind === 'carreaux_m2'
                          ? 'carrelage'
                          : prodForm.subCategory.toLowerCase().includes('robinet') ||
                            prodForm.subCategory.toLowerCase().includes('accessoire')
                          ? 'robinetterie'
                          : 'sanitaire'
                      }
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === 'carrelage') {
                          setProdForm((p) => ({
                            ...p,
                            category: 'Revêtements Sols & Murs',
                            subCategory: 'Carrelage Grès Cérame',
                            unit: 'm²',
                            stockKind: 'carreaux_m2',
                            alertThreshold: 200,
                          }));
                        } else if (v === 'faience') {
                          setProdForm((p) => ({
                            ...p,
                            category: 'Revêtements Muraux',
                            subCategory: 'Faïence & Mosaïque',
                            unit: 'm²',
                            stockKind: 'carreaux_m2',
                            alertThreshold: 200,
                          }));
                        } else if (v === 'robinetterie') {
                          setProdForm((p) => ({
                            ...p,
                            category: 'Sanitaires & Plomberie',
                            subCategory: 'Robinetterie & Accessoires',
                            unit: 'pièce',
                            stockKind: 'accessoire_piece',
                            alertThreshold: 10,
                          }));
                        } else {
                          setProdForm((p) => ({
                            ...p,
                            category: 'Sanitaires & Plomberie',
                            subCategory: 'Équipements Sanitaires',
                            unit: 'pièce',
                            stockKind: 'accessoire_piece',
                            alertThreshold: 10,
                          }));
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-sky-500/40 text-white font-semibold"
                    >
                      <option value="carrelage">
                        Bloc 01 · Carrelage (Stock en m² · Alerte ≤ 200 m²)
                      </option>
                      <option value="sanitaire">
                        Bloc 02 · Sanitaire : WC, Lavabos, Vasques (Stock pièces · Alerte ≤ 10)
                      </option>
                      <option value="robinetterie">
                        Bloc 03 · Robinetterie &amp; Accessoires (Stock pièces · Alerte ≤ 10)
                      </option>
                      <option value="faience">
                        Bloc 04 · Faïence &amp; Mosaïque (Stock en m² · Alerte ≤ 200 m²)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-0.5">Référence *</label>
                    <input
                      type="text"
                      required
                      placeholder="P2M-..."
                      value={prodForm.ref}
                      onChange={(e) => setProdForm((p) => ({ ...p, ref: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-0.5">Nom du produit *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Carreau Grès Cérame..."
                      value={prodForm.name}
                      onChange={(e) => setProdForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-0.5">Marque *</label>
                    <input
                      type="text"
                      required
                      placeholder="Marque"
                      value={prodForm.brand}
                      onChange={(e) => setProdForm((p) => ({ ...p, brand: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-0.5">Catégorie *</label>
                    <input
                      type="text"
                      required
                      placeholder="Catégorie"
                      value={prodForm.category}
                      onChange={(e) => setProdForm((p) => ({ ...p, category: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-0.5">Dimensions</label>
                    <input
                      type="text"
                      placeholder="Ex: 60×120 cm"
                      value={prodForm.dimensions}
                      onChange={(e) => setProdForm((p) => ({ ...p, dimensions: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-0.5">Prix vente (FCFA)</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Prix vente FCFA"
                      value={prodForm.indicativePriceFCFA}
                      onChange={(e) =>
                        setProdForm((p) => ({
                          ...p,
                          indicativePriceFCFA: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-emerald-300 mb-0.5">
                      Stock ({prodForm.stockKind === 'carreaux_m2' ? 'm²' : 'produits'})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={prodForm.stockQty}
                      onChange={(e) =>
                        setProdForm((p) => ({ ...p, stockQty: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-emerald-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-amber-300 mb-0.5">
                      Seuil alerte ({prodForm.stockKind === 'carreaux_m2' ? 'm²' : 'produits'})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={prodForm.alertThreshold}
                      onChange={(e) =>
                        setProdForm((p) => ({
                          ...p,
                          alertThreshold: Math.max(
                            0,
                            Number(e.target.value) || defaultAlertThreshold(p.stockKind)
                          ),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-0.5">Unité</label>
                    <input
                      type="text"
                      placeholder="Unité (m², pièce...)"
                      value={prodForm.unit}
                      onChange={(e) => setProdForm((p) => ({ ...p, unit: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-0.5">Disponibilité</label>
                    <select
                      value={prodForm.availability}
                      onChange={(e) => setProdForm((p) => ({ ...p, availability: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="En stock">En stock</option>
                      <option value="Sur commande">Sur commande</option>
                      <option value="Stock limité">Stock limité</option>
                      <option value="Rupture">Rupture</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <ImageUploadField
                      label="Photo du produit P2M"
                      value={prodForm.imageUrl}
                      onChange={(url) => setProdForm((p) => ({ ...p, imageUrl: url }))}
                      onNotify={notify}
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end gap-2 pt-2.5 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setShowProdForm(false);
                        setEditingProd(null);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{editingProd ? 'Enregistrer' : 'Créer produit'}</span>
                    </button>
                  </div>
                </form>
              </AdminCompactModal>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Réf</th>
                      <th className="p-3">Produit</th>
                      <th className="p-3">Catégorie / Dimensions</th>
                      <th className="p-3 text-right">Stock Temps Réel</th>
                      <th className="p-3 text-right">Prix FCFA</th>
                      <th className="p-3">Disponibilité</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {products.map((p) => {
                      const stock = extractP2mStock(p);
                      const restockAdd = stock.stockKind === 'carreaux_m2' ? 250 : 20;
                      return (
                      <tr key={p.id} className="hover:bg-slate-800/40">
                        <td className="p-3 font-mono font-bold text-sky-400">{p.ref}</td>
                        <td className="p-3 font-bold text-white">{p.name}</td>
                        <td className="p-3 text-slate-300">
                          {p.category} · <span className="font-mono">{p.dimensions}</span>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full font-mono font-bold text-[11px] border ${
                                stock.isOut
                                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                                  : stock.isAlert
                                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                              }`}
                            >
                              {stock.stockQty} {stock.unitLabel}
                              {stock.isAlert ? ` (⚠️ ≤ ${stock.alertThreshold})` : ''}
                            </span>
                            <button
                              type="button"
                              disabled={restockBusyId === p.id}
                              onClick={() => handleAdjustStock(p.id, 'add', restockAdd)}
                              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-600/30 border border-slate-700 text-emerald-300 text-[10px] font-bold"
                              title={`Ajouter +${restockAdd} ${stock.unitLabel}`}
                            >
                              +{restockAdd}
                            </button>
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-white">
                          {Number(p.indicativePriceFCFA).toLocaleString('fr-FR')} F/{p.unit}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${
                              p.availability === 'Rupture'
                                ? 'bg-rose-500/15 text-rose-300'
                                : p.availability === 'Stock limité'
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {p.availability}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const st = extractP2mStock(p);
                                setEditingProd(p);
                                setProdForm({
                                  ref: p.ref,
                                  name: p.name,
                                  category: p.category,
                                  subCategory: p.subCategory || 'Standard',
                                  brand: p.brand,
                                  dimensions: p.dimensions,
                                  unit: p.unit,
                                  indicativePriceFCFA: Number(p.indicativePriceFCFA) || 0,
                                  isPriceVisible: p.isPriceVisible,
                                  availability: p.availability,
                                  leadTime: p.leadTime,
                                  imageUrl: Array.isArray((p as any).images) ? (p as any).images[0] || '' : '',
                                  stockKind: st.stockKind,
                                  stockQty: st.stockQty,
                                  alertThreshold: st.alertThreshold,
                                });
                                setShowProdForm(true);
                              }}
                              className="p-1.5 rounded bg-slate-800 text-sky-300"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              className="p-1.5 rounded bg-slate-800 hover:bg-rose-600/30 text-rose-400"
                              title="Supprimer ce produit"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'needs' ? (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-white">
                Expressions de besoins reçues (Panier P2M isolé)
              </h2>
              {needs.map((n) => (
                <div
                  key={n.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row justify-between gap-4"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono font-bold">
                        {n.needNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200">{n.status}</span>
                    </div>
                    <div className="text-sm font-bold text-white">
                      {n.clientName} {n.company ? `- ${n.company}` : ''} ({n.phone})
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(n.items || []).map((i, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono"
                        >
                          {i.qty} {i.unit} · {i.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {n.status !== 'Converti' && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await callP2mOp('need', 'convertToDoc', { id: n.id, docType: 'Devis' });
                            const mappedLines = (n.items || []).map((i) => {
                              const match = products.find(
                                (pr) =>
                                  (i.sku && pr.ref.toUpperCase() === i.sku.toUpperCase()) ||
                                  pr.name.toLowerCase() === i.name.toLowerCase()
                              );
                              return {
                                ref: match?.ref || i.sku || '',
                                description: i.name,
                                qty: Number(i.qty) || 1,
                                unit: i.unit || match?.unit || 'm²',
                                unitCostFCFA: 0,
                                unitPrice: Number(i.unitPrice ?? match?.indicativePriceFCFA ?? 0),
                              };
                            });
                            const subtotalHT = mappedLines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
                            const tvaAmount = Math.round(subtotalHT * 0.18);
                            await fetch('/api/entity-workspace/p2m', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                recordType: 'quote',
                                title: `Devis ${n.needNumber} — ${n.clientName}`,
                                status: 'En attente',
                                data: {
                                  docType: 'Devis',
                                  docDate: new Date().toISOString().slice(0, 10),
                                  clientName: n.company ? `${n.clientName} (${n.company})` : n.clientName,
                                  clientPhone: n.phone,
                                  applyTva: true,
                                  subtotalHT,
                                  tvaAmount,
                                  totalTTC: subtotalHT + tvaAmount,
                                  lines: mappedLines,
                                },
                              }),
                            });
                            await loadWorkspace();
                            setTab('quotes');
                            notify('Besoin converti en Devis séparé P2M.');
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'Erreur conversion devis', true);
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        Convertir en Devis
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {needs.length === 0 && (
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
                  Aucune expression de besoin reçue depuis le panier P2M.
                </div>
              )}
            </div>
          ) : tab === 'clients' ? (
            <UnifiedEntityCrudWorkspace entityId="p2m" initialTab="clients" />
          ) : (
            <div className="space-y-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch('/api/p2m/admin/workspace', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(pwdForm),
                  });
                  const data = await res.json();
                  if (!res.ok) return notify(data.error || 'Erreur', true);
                  setPwdForm({ currentPassword: '', newPassword: '' });
                  await loadWorkspace();
                  notify('Mot de passe P2M mis à jour.');
                }}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md space-y-3 text-xs"
              >
                <h2 className="text-sm font-bold text-white">Changer le mot de passe P2M</h2>
                <input
                  type="password"
                  required
                  placeholder="Mot de passe actuel"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-700 text-white"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Nouveau mot de passe (min 8 caractères)"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-700 text-white"
                />
                <button type="submit" className="px-4 py-2 rounded bg-sky-500 text-slate-950 font-bold">
                  Mettre à jour
                </button>
              </form>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2 text-xs font-mono">
                <h3 className="text-sm font-bold text-white font-sans">Audit P2M</h3>
                {auditLogs.map((a) => (
                  <div key={a.id} className="flex justify-between py-1.5 border-b border-slate-800">
                    <span className="text-sky-400">{a.action}</span>
                    <span className="text-slate-400">
                      {a.actor} · {new Date(a.createdAt).toLocaleString('fr-FR')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Supprimer un produit P2M"
        itemName={deleteTarget ? `${deleteTarget.ref} — ${deleteTarget.name}` : ''}
        description="Ce produit sera retiré du catalogue public P2M (/catalogue et /entites/p2m)."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            const res = await fetch(
              `/api/p2m/admin/products?id=${encodeURIComponent(deleteTarget.id)}`,
              { method: 'DELETE' }
            );
            if (!res.ok) throw new Error('Suppression impossible');
            setProducts((prev) => prev.filter((item) => item.id !== deleteTarget.id));
            await loadWorkspace();
            await queryClient.invalidateQueries({ queryKey: ['products'] });
            await queryClient.invalidateQueries({ queryKey: ['product'] });
            notify(`Produit ${deleteTarget.ref} supprimé définitivement.`);
            setDeleteTarget(null);
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Erreur de suppression', true);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
