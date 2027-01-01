'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  FileText,
  CheckCircle2,
  Truck,
  Factory,
  Layers,
  ShieldCheck,
  Calendar,
  MapPin,
  Lock,
  MessageCircle,
  Printer,
  Receipt,
  FileCheck2,
  UserCheck,
  AlertTriangle,
  KeyRound,
} from 'lucide-react';
import { store, CartEntityId, CartItem } from '@/lib/store';
import { Breadcrumb } from '@/components/layout/Breadcrumb';
import { SITE_IMAGES } from '@/data/siteImages';

interface EntityCartMeta {
  id: CartEntityId;
  label: string;
  shortLabel: string;
  legalHeader: string;
  addressLine: string;
  phoneLine: string;
  subtitle: string;
  catalogHref: string;
  catalogLabel: string;
  adminHref: string;
  authEndpoint: string;
  waAdvisorPhone: string;
  waAdvisorDisplay: string;
  waAdvisorContact: string;
  accentBadge: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ENTITY_META: Record<CartEntityId, EntityCartMeta> = {
  p2m: {
    id: 'p2m',
    label: 'P2M Showroom',
    shortLabel: 'P2M',
    legalHeader: 'P2M SHOWROOM · Polytech Matériaux & Matériels',
    addressLine: 'Écosystème Magatte Niang · Dakar, Sénégal',
    phoneLine: 'Tél. +221 78 424 64 45 · www.magatteniang-expert.sn',
    subtitle: 'Carrelage porcelaine, marbre, robinetterie & sanitaires premium',
    catalogHref: '/catalogue',
    catalogLabel: 'Catalogue P2M',
    adminHref: '/entites/p2m/admin',
    authEndpoint: '/api/p2m/auth/login',
    waAdvisorPhone: '221784246445',
    waAdvisorDisplay: '+221 78 424 64 45',
    waAdvisorContact: 'Service Commercial P2M Showroom',
    accentBadge: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    icon: Layers,
  },
  'sbs-industries': {
    id: 'sbs-industries',
    label: 'SB-S Industrie',
    shortLabel: 'SBS Industrie',
    legalHeader: 'SB-S INDUSTRIE · Préfabrication Béton & Agglos',
    addressLine: 'Zone Franche Industrielle de Mbao · Dakar, Sénégal',
    phoneLine: 'Tél. +221 77 566 48 06 · www.magatteniang-expert.sn',
    subtitle: 'Agglos creux, agglos pleins (15×20×40 / 20×20×40), hourdis & pavés',
    catalogHref: '/entites/sbs-industries',
    catalogLabel: 'Catalogue SB-S Industrie',
    adminHref: '/entites/sbs-industries/admin',
    authEndpoint: '/api/sbs-industrie/auth/login',
    waAdvisorPhone: '221775664806',
    waAdvisorDisplay: '+221 77 566 48 06',
    waAdvisorContact: 'Salimata SOW · SB-S Industrie',
    accentBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    icon: Factory,
  },
  'sbs-logistik': {
    id: 'sbs-logistik',
    label: 'SB-S Logistik',
    shortLabel: 'SBS Logistik',
    legalHeader: 'SB-S LOGISTIK · Flotte Lourde & Engins BTP',
    addressLine: 'Zone Franche Industrielle de Mbao · Dakar, Sénégal',
    phoneLine: 'Tél. +221 77 858 61 05 · www.magatteniang-expert.sn',
    subtitle: 'Location d’engins lourds, levage, terrassement & transport de chantier',
    catalogHref: '/entites/sbs-logistik',
    catalogLabel: 'Parc SB-S Logistik',
    adminHref: '/entites/sbs-logistik/admin',
    authEndpoint: '/api/sbs-logistik/auth/login',
    waAdvisorPhone: '221778586105',
    waAdvisorDisplay: '+221 77 858 61 05',
    waAdvisorContact: 'Rokhaya KANE · SB-S Logistik',
    accentBadge: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    icon: Truck,
  },
};

function normalizeEntityParam(raw: string | null): CartEntityId {
  if (raw === 'sbs-industries') return 'sbs-industries';
  if (raw === 'sbs-logistik') return 'sbs-logistik';
  return 'p2m';
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizePhoneForWa(raw: string): string {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.length === 9 && /^(70|75|76|77|78|33)/.test(digits)) {
    return `221${digits}`;
  }
  return digits;
}

interface EmittedLineSnapshot {
  ref: string;
  description: string;
  qty: number;
  unit: string;
  unitPrice: number;
}

interface SubmittedDocSnapshot {
  kind: 'quote' | 'invoice';
  issuerMode: boolean;
  refNumber: string;
  docDate: string;
  entityLabel: string;
  legalHeader: string;
  addressLine: string;
  phoneLine: string;
  clientName: string;
  clientCompany: string;
  clientPhone: string;
  deliveryLocation: string;
  paymentMethod?: string;
  status: string;
  applyTva: boolean;
  subtotalHT: number;
  tvaAmount: number;
  totalTTC: number;
  notes: string;
  itemsCount: number;
  lines: EmittedLineSnapshot[];
  stockAlerts?: Array<{
    name: string;
    stockQty: number;
    unitLabel: string;
    alertThreshold: number;
  }>;
}

function printEmittedDocument(doc: SubmittedDocSnapshot) {
  const docTitle = doc.kind === 'invoice' ? 'FACTURE' : 'DEVIS / PRO FORMA';
  const w = window.open('', '_blank', 'width=900,height=720');
  if (!w) return;
  w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${escapeHtml(doc.refNumber)} — ${escapeHtml(doc.entityLabel)}</title>
  <style>
    body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;margin:28px;font-size:12px}
    .hdr{display:flex;justify-content:space-between;border-bottom:3px solid #0f172a;padding-bottom:12px;margin-bottom:18px}
    h1{margin:0;color:#0f172a;font-size:18px} .sub{color:#475569;font-size:11px;margin-top:4px;line-height:1.45}
    .box{background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:6px;margin-bottom:16px;line-height:1.55}
    table{width:100%;border-collapse:collapse;margin-bottom:16px}
    th{background:#0f172a;color:#fff;padding:8px;text-align:left;font-size:11px}
    td{border-bottom:1px solid #e2e8f0;padding:8px} .r{text-align:right}
    .tot{width:310px;margin-left:auto;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden}
    .tot div{display:flex;justify-content:space-between;padding:7px 12px;border-bottom:1px solid #e2e8f0}
    .tot .ttc{background:#0f172a;color:#fff;font-weight:700;font-size:14px}
    .note{margin-top:16px;padding:10px 12px;border-left:3px solid #0284c7;background:#f0f9ff;font-size:11px}
    @media print{button{display:none}}
  </style></head><body>
    <div class="hdr">
      <div>
        <h1>${escapeHtml(doc.legalHeader)}</h1>
        <div class="sub">${escapeHtml(doc.addressLine)}<br>${escapeHtml(doc.phoneLine)}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:16px;font-weight:800;color:#0284c7">${docTitle}</div>
        <div>N° <strong>${escapeHtml(doc.refNumber)}</strong></div>
        <div>Date : ${escapeHtml(doc.docDate)}</div>
        <div>Statut : ${escapeHtml(doc.status)}</div>
      </div>
    </div>
    <div class="box">
      <strong>Émetteur :</strong> ${escapeHtml(doc.entityLabel)}<br>
      <strong>Destinataire (Client) :</strong> ${escapeHtml(doc.clientName)}${
        doc.clientCompany ? ` — ${escapeHtml(doc.clientCompany)}` : ''
      }${doc.clientPhone ? ` · Tél. ${escapeHtml(doc.clientPhone)}` : ''}<br>
      <strong>Lieu de livraison / Chantier :</strong> ${escapeHtml(doc.deliveryLocation || 'Dakar')}<br>
      ${
        doc.kind === 'invoice'
          ? `<strong>Mode de règlement :</strong> ${escapeHtml(doc.paymentMethod || 'Virement bancaire')}`
          : '<strong>Validité du devis pro forma :</strong> 15 jours (document non facturé avant validation client)'
      }
    </div>
    <table><thead><tr><th>Réf</th><th>Désignation</th><th class="r">Qté</th><th>Unité</th><th class="r">P.U. HT (FCFA)</th><th class="r">Total HT</th></tr></thead><tbody>
    ${doc.lines
      .map(
        (l) =>
          `<tr><td>${escapeHtml(l.ref || '—')}</td><td>${escapeHtml(l.description)}</td><td class="r">${l.qty}</td><td>${escapeHtml(l.unit)}</td><td class="r">${l.unitPrice.toLocaleString('fr-FR')}</td><td class="r"><strong>${(l.qty * l.unitPrice).toLocaleString('fr-FR')}</strong></td></tr>`
      )
      .join('')}
    </tbody></table>
    <div class="tot">
      <div><span>Total HT</span><span>${doc.subtotalHT.toLocaleString('fr-FR')} FCFA</span></div>
      ${doc.applyTva ? `<div><span>TVA (18 %)</span><span>${doc.tvaAmount.toLocaleString('fr-FR')} FCFA</span></div>` : ''}
      <div class="ttc"><span>${doc.kind === 'quote' ? 'TOTAL PRO FORMA' : 'NET À PAYER'}</span><span>${doc.totalTTC.toLocaleString('fr-FR')} FCFA</span></div>
    </div>
    ${doc.notes ? `<div class="note"><strong>Observations :</strong> ${escapeHtml(doc.notes)}</div>` : ''}
    <div style="margin-top:26px;text-align:right"><button onclick="window.print()" style="padding:10px 18px;background:#0f172a;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:700">Imprimer / Enregistrer en PDF</button></div>
  </body></html>`);
  w.document.close();
}

function PanierIsolateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramEntity = searchParams?.get('entite') ?? null;

  const [activeEntity, setActiveEntity] = useState<CartEntityId>(() =>
    normalizeEntityParam(paramEntity)
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [counts, setCounts] = useState<Record<CartEntityId, number>>({
    p2m: 0,
    'sbs-industries': 0,
    'sbs-logistik': 0,
  });

  // Session gestionnaire detectee automatiquement selon l'entite active
  const [managerAuth, setManagerAuth] = useState<{
    checked: boolean;
    authenticated: boolean;
    displayName: string;
  }>({ checked: false, authenticated: false, displayName: '' });

  const [actorMode, setActorMode] = useState<'issuer' | 'client'>('client');
  const [docKind, setDocKind] = useState<'quote' | 'invoice'>('quote');
  const [applyTva, setApplyTva] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('Virement bancaire');
  const [invoiceStatus, setInvoiceStatus] = useState<'Émise / À régler' | 'Payée'>('Émise / À régler');

  // Mini connexion rapide gestionnaire sans quitter /panier
  const [loginUser, setLoginUser] = useState('');
  const [loginPwd, setLoginPwd] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [submittedResult, setSubmittedResult] = useState<SubmittedDocSnapshot | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [clientData, setClientData] = useState({
    name: '',
    company: '',
    phone: '',
    whatsapp: '',
    email: '',
    deliveryLocation: '',
    startDate: '',
    urgency: 'Normale',
    withOperator: true,
    notes: '',
  });

  useEffect(() => {
    const target = normalizeEntityParam(paramEntity);
    setActiveEntity(target);
    setSubmittedResult(null);
    setSubmitError('');
  }, [paramEntity]);

  const checkEntitySession = useCallback(async (entity: CartEntityId) => {
    const endpoint = ENTITY_META[entity].authEndpoint;
    setManagerAuth((prev) => ({ ...prev, checked: false }));
    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      const ok = Boolean(data?.authenticated);
      setManagerAuth({
        checked: true,
        authenticated: ok,
        displayName: ok ? data?.manager?.displayName || ENTITY_META[entity].label : '',
      });
      if (ok) {
        setActorMode('issuer');
      }
    } catch {
      setManagerAuth({ checked: true, authenticated: false, displayName: '' });
    }
  }, []);

  const refreshAll = (entity: CartEntityId) => {
    setCart(store.getCart(entity));
    setCounts(store.getAllCartCounts());
  };

  useEffect(() => {
    refreshAll(activeEntity);
    checkEntitySession(activeEntity);
  }, [activeEntity, checkEntitySession]);

  const switchEntityTab = (entity: CartEntityId) => {
    setActiveEntity(entity);
    setSubmittedResult(null);
    setSubmitError('');
    setLoginError('');
    router.replace(`/panier?entite=${entity}`, { scroll: false });
  };

  const handleUpdateQty = (productId: string, newQty: number, days?: number) => {
    store.updateCartQuantity(productId, newQty, activeEntity, days);
    refreshAll(activeEntity);
    window.dispatchEvent(new Event('storage'));
  };

  const handleClear = () => {
    store.clearCart(activeEntity);
    refreshAll(activeEntity);
    window.dispatchEvent(new Event('storage'));
  };

  const handleQuickManagerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const res = await fetch(meta.authEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(loginUser.trim() ? { username: loginUser.trim() } : {}),
          password: loginPwd,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.authenticated) {
        throw new Error(data?.error || 'Identifiants gestionnaire incorrects.');
      }
      setLoginPwd('');
      setManagerAuth({
        checked: true,
        authenticated: true,
        displayName: data?.manager?.displayName || meta.label,
      });
      setActorMode('issuer');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Connexion impossible.');
    } finally {
      setLoginBusy(false);
    }
  };

  const isLogistik = activeEntity === 'sbs-logistik';
  const meta = ENTITY_META[activeEntity];
  const EntityIcon = meta.icon;

  const subtotalHT = cart.reduce((sum, item) => {
    const unit = item.product.indicativePriceFCFA || 0;
    const days = isLogistik ? Math.max(1, item.days || 1) : 1;
    return sum + unit * item.quantity * days;
  }, 0);

  const effectiveTvaRate = actorMode === 'issuer' && !applyTva ? 0 : 0.18;
  const taxAmount = Math.round(subtotalHT * effectiveTvaRate);
  const totalTTC = subtotalHT + taxAmount;

  const buildCartLines = (): EmittedLineSnapshot[] =>
    cart.map((item) => {
      const days = isLogistik ? Math.max(1, item.days || 1) : 1;
      const effectiveQty = isLogistik ? item.quantity * days : item.quantity;
      const unitLabel = isLogistik ? 'j·unité' : item.product.unit || 'u';
      return {
        ref: item.product.ref || '',
        description:
          isLogistik && days > 1
            ? `${item.product.name} (${item.quantity} engin × ${days} j)`
            : item.product.name,
        qty: effectiveQty,
        unit: unitLabel,
        unitPrice: item.product.indicativePriceFCFA || 0,
      };
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!clientData.name.trim() || !clientData.phone.trim() || cart.length === 0) {
      setSubmitError('Veuillez renseigner le nom du client et son numéro de téléphone.');
      return;
    }

    const linesSnapshot = buildCartLines();
    const docDate = new Date().toISOString().slice(0, 10);
    const clientDisplay = clientData.company.trim()
      ? `${clientData.name.trim()} (${clientData.company.trim()})`
      : clientData.name.trim();

    setSubmitting(true);
    try {
      // ================================================================
      // MODE 1 : L'ENTITE (P2M / SBS Industrie / SBS Logistik) EMET VERS SON CLIENT
      // ================================================================
      if (actorMode === 'issuer' && managerAuth.authenticated) {
        const isInvoice = docKind === 'invoice';
        const statusValue = isInvoice ? invoiceStatus : 'Envoyé';
        const res = await fetch(`/api/entity-workspace/${activeEntity}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recordType: isInvoice ? 'invoice' : 'quote',
            title: `${isInvoice ? 'Facture' : 'Devis Pro Forma'} — ${clientDisplay}`,
            status: statusValue,
            data: {
              docType: isInvoice ? 'Facture' : 'Devis',
              docDate,
              clientName: clientDisplay,
              clientPhone: clientData.whatsapp.trim() || clientData.phone.trim(),
              clientEmail: clientData.email.trim(),
              clientCompany: clientData.company.trim(),
              deliveryLocation: clientData.deliveryLocation.trim() || 'Dakar',
              paymentMethod: isInvoice ? paymentMethod : undefined,
              applyTva,
              subtotalHT,
              tvaAmount: taxAmount,
              totalTTC,
              totalCostHT: 0,
              grossMarginHT: subtotalHT,
              amountPaidFCFA: isInvoice && invoiceStatus === 'Payée' ? totalTTC : 0,
              notes: [
                clientData.deliveryLocation.trim()
                  ? `Livraison : ${clientData.deliveryLocation.trim()}`
                  : '',
                clientData.notes.trim(),
              ]
                .filter(Boolean)
                .join(' · '),
              source: `panier-emetteur-${activeEntity}`,
              lines: linesSnapshot.map((l) => ({
                ref: l.ref,
                description: l.description,
                qty: l.qty,
                unit: l.unit,
                unitCostFCFA: 0,
                unitPrice: l.unitPrice,
              })),
            },
          }),
        });

        const created = await res.json().catch(() => ({}));
        if (!res.ok || !created?.item) {
          throw new Error(
            created?.error || `Impossible d'émettre le document ${meta.shortLabel}.`
          );
        }

        let stockAlerts: SubmittedDocSnapshot['stockAlerts'] = undefined;
        if (isInvoice && activeEntity === 'p2m') {
          try {
            const stockRes = await fetch('/api/p2m/admin/stock', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'syncInvoiceSale',
                invoiceCode: created.item.code,
                previousLines: [],
                nextLines: linesSnapshot.map((l) => ({
                  ref: l.ref,
                  description: l.description,
                  qty: l.qty,
                })),
              }),
            });
            const stockData = await stockRes.json().catch(() => ({}));
            if (Array.isArray(stockData?.triggeredAlerts) && stockData.triggeredAlerts.length > 0) {
              stockAlerts = stockData.triggeredAlerts;
            }
          } catch {
            // Non bloquant
          }
        }

        const countSnapshot = cart.length;
        store.clearCart(activeEntity);
        refreshAll(activeEntity);
        window.dispatchEvent(new Event('storage'));

        setSubmittedResult({
          kind: isInvoice ? 'invoice' : 'quote',
          issuerMode: true,
          refNumber: created.item.code || `${isInvoice ? 'FAC' : 'DEV'}-${meta.shortLabel}`,
          docDate,
          entityLabel: meta.label,
          legalHeader: meta.legalHeader,
          addressLine: meta.addressLine,
          phoneLine: meta.phoneLine,
          clientName: clientData.name.trim(),
          clientCompany: clientData.company.trim(),
          clientPhone: clientData.whatsapp.trim() || clientData.phone.trim(),
          deliveryLocation: clientData.deliveryLocation.trim() || 'Dakar',
          paymentMethod: isInvoice ? paymentMethod : undefined,
          status: statusValue,
          applyTva,
          subtotalHT,
          tvaAmount: taxAmount,
          totalTTC,
          notes: clientData.notes.trim(),
          itemsCount: countSnapshot,
          lines: linesSnapshot,
          stockAlerts,
        });
        return;
      }

      // ================================================================
      // MODE 2 : VISITEUR / CLIENT — GENERATION D'UN DEVIS PRO FORMA EMIS PAR L'ENTITE
      // ================================================================
      const quoteRes = await fetch('/api/public/cart-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityId: activeEntity,
          clientName: clientData.name.trim(),
          company: clientData.company.trim(),
          phone: clientData.phone.trim(),
          email: clientData.email.trim(),
          deliveryLocation: clientData.deliveryLocation.trim() || 'Dakar',
          notes: clientData.notes.trim(),
          applyTva: true,
          lines: linesSnapshot,
        }),
      });
      const quoteData = await quoteRes.json().catch(() => ({}));
      if (!quoteRes.ok) {
        throw new Error(quoteData?.error || 'Impossible de générer le devis pro forma.');
      }

      let refNumber = quoteData?.quote?.code || `DEV-${meta.shortLabel}`;

      // Tracabilite complementaire dans les boites de reception specifiques (P2M / Logistik)
      if (activeEntity === 'sbs-logistik') {
        const maxDays = Math.max(1, ...cart.map((c) => c.days || 1));
        await fetch('/api/sbs-logistik/public/need', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientName: clientData.name.trim(),
            company: clientData.company.trim(),
            phone: clientData.phone.trim(),
            whatsapp: clientData.whatsapp.trim() || clientData.phone.trim(),
            email: clientData.email.trim(),
            siteLocation: clientData.deliveryLocation.trim() || 'Dakar',
            startDate: clientData.startDate,
            durationDays: maxDays,
            withOperator: clientData.withOperator,
            urgency: clientData.urgency,
            notes: clientData.notes.trim(),
            source: 'Panier isolé SBS Logistik',
            items: cart.map((item) => ({
              equipmentId: item.product.id,
              code: item.product.ref,
              title: item.product.name,
              brand: item.product.brand || 'Standard Industriel',
              category: item.product.category,
              qty: item.quantity,
              days: Math.max(1, item.days || 1),
              dailyRateFCFA: item.product.indicativePriceFCFA || 0,
            })),
          }),
        }).catch(() => undefined);
      } else if (activeEntity === 'p2m') {
        await fetch('/api/p2m/public/need', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientName: clientData.name.trim(),
            company: clientData.company.trim(),
            phone: clientData.phone.trim(),
            email: clientData.email.trim(),
            city: clientData.deliveryLocation.trim() || 'Dakar',
            notes: clientData.notes.trim(),
            items: cart.map((item) => ({
              productId: item.product.id,
              sku: item.product.ref,
              name: item.product.name,
              category: item.product.category,
              qty: item.quantity,
              unit: item.product.unit,
              unitPrice: item.product.indicativePriceFCFA || 0,
            })),
          }),
        }).catch(() => undefined);
      }

      const quoteItems = cart.map((item) => ({
        productId: item.product.id,
        description: `${item.product.name} (${item.product.ref})`,
        quantity: item.quantity,
        unit: item.product.unit,
        unitPriceFCFA: item.product.indicativePriceFCFA || 0,
        totalPriceFCFA: (item.product.indicativePriceFCFA || 0) * item.quantity,
      }));

      store.createQuote({
        entityId: activeEntity,
        clientName: clientData.name.trim(),
        clientEmail: clientData.email.trim() || 'client@magatteniang-expert.sn',
        clientPhone: clientData.phone.trim(),
        clientCompany: clientData.company.trim(),
        validUntil: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
        items: quoteItems,
        totalHT: subtotalHT,
        taxRate: 18,
        totalTTC,
        notes: `Devis Pro Forma ${refNumber} émis par ${meta.label} · Livraison : ${
          clientData.deliveryLocation || 'Dakar'
        }`,
      });

      const countSnapshot = cart.length;
      store.clearCart(activeEntity);
      refreshAll(activeEntity);
      window.dispatchEvent(new Event('storage'));

      setSubmittedResult({
        kind: 'quote',
        issuerMode: false,
        refNumber,
        docDate,
        entityLabel: meta.label,
        legalHeader: meta.legalHeader,
        addressLine: meta.addressLine,
        phoneLine: meta.phoneLine,
        clientName: clientData.name.trim(),
        clientCompany: clientData.company.trim(),
        clientPhone: clientData.phone.trim(),
        deliveryLocation: clientData.deliveryLocation.trim() || 'Dakar',
        status: 'En attente de confirmation client',
        applyTva: true,
        subtotalHT,
        tvaAmount: Math.round(subtotalHT * 0.18),
        totalTTC: subtotalHT + Math.round(subtotalHT * 0.18),
        notes: clientData.notes.trim(),
        itemsCount: countSnapshot,
        lines: linesSnapshot,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erreur inattendue');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    const clientWaDigits = normalizePhoneForWa(submittedResult.clientPhone);
    const clientWaMessage = `Bonjour ${submittedResult.clientName},\nVeuillez trouver ci-joint votre ${
      submittedResult.kind === 'invoice' ? 'Facture' : 'Devis Pro Forma'
    } N° ${submittedResult.refNumber} émis par ${submittedResult.entityLabel} :\n\n${submittedResult.lines
      .map(
        (l, idx) =>
          `${idx + 1}. ${l.description} (${l.qty} ${l.unit}) — ${(l.qty * l.unitPrice).toLocaleString('fr-FR')} FCFA HT`
      )
      .join('\n')}\n\nTotal TTC : ${submittedResult.totalTTC.toLocaleString('fr-FR')} FCFA\nCordialement,\n${submittedResult.entityLabel} — Écosystème Magatte Niang`;

    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-brand-900 py-14 px-4">
        <div className="max-w-2xl mx-auto bg-white dark:bg-brand-950 border border-neutral-200 dark:border-brand-700 rounded-l p-7 text-center space-y-5 shadow-md">
          <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-500 rounded-full flex items-center justify-center mx-auto border border-emerald-200 dark:border-emerald-800/40">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-mono font-bold text-accent-500 tracking-wider">
              {submittedResult.issuerMode
                ? `Document émis officiellement par ${submittedResult.entityLabel}`
                : `Devis Pro Forma généré · Émis par ${submittedResult.entityLabel}`}
            </span>
            <h1 className="text-2xl font-title font-bold text-neutral-900 dark:text-white">
              {submittedResult.kind === 'invoice'
                ? `Facture ${submittedResult.refNumber} émise`
                : `Devis Pro Forma ${submittedResult.refNumber} prêt`}
            </h1>
            <p className="text-xs text-neutral-600 dark:text-neutral-300">
              Émetteur : <strong>{submittedResult.entityLabel}</strong> · Destinataire :{' '}
              <strong>{submittedResult.clientName}</strong>
            </p>
          </div>

          {submittedResult.stockAlerts && submittedResult.stockAlerts.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-400/50 rounded-m p-3.5 text-left space-y-1">
              <div className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                Alerte seuil de stock déclenchée après facturation :
              </div>
              <ul className="text-xs text-amber-900 dark:text-amber-200 font-mono space-y-0.5 pl-5 list-disc">
                {submittedResult.stockAlerts.map((a, idx) => (
                  <li key={idx}>
                    {a.name} : <strong>{a.stockQty} {a.unitLabel}</strong> restant(s) (seuil ≤ {a.alertThreshold})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-neutral-50 dark:bg-brand-900 border border-neutral-200 dark:border-brand-700 rounded-m p-4 text-left space-y-2.5 font-mono text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-200 dark:border-brand-800">
              <span className="text-neutral-500">Référence document :</span>
              <strong className="text-accent-500 text-sm">{submittedResult.refNumber}</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-neutral-500">Émetteur :</span>
              <strong className="text-neutral-900 dark:text-white">{submittedResult.entityLabel}</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-neutral-500">Client destinataire :</span>
              <strong className="text-neutral-900 dark:text-white">{submittedResult.clientName}</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-neutral-500">Lignes :</span>
              <span>{submittedResult.itemsCount} article(s)</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-neutral-200 dark:border-brand-800 text-sm">
              <span className="font-bold">Montant TTC :</span>
              <strong className="text-accent-500 font-bold tabular-nums">
                {submittedResult.totalTTC > 0
                  ? `${submittedResult.totalTTC.toLocaleString('fr-FR')} FCFA`
                  : 'Sur étude'}
              </strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              onClick={() => printEmittedDocument(submittedResult)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-m bg-slate-900 dark:bg-sky-500 hover:opacity-90 text-white dark:text-slate-950 font-bold text-xs shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer / Télécharger PDF A4</span>
            </button>

            {submittedResult.issuerMode ? (
              <a
                href={
                  clientWaDigits
                    ? `https://wa.me/${clientWaDigits}?text=${encodeURIComponent(clientWaMessage)}`
                    : `https://wa.me/?text=${encodeURIComponent(clientWaMessage)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-m bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Envoyer au client sur WhatsApp</span>
              </a>
            ) : (
              <a
                href={`https://wa.me/${meta.waAdvisorPhone}?text=${encodeURIComponent(
                  `Bonjour ${meta.waAdvisorContact}, j'ai généré le Devis Pro Forma N° ${submittedResult.refNumber} (${submittedResult.itemsCount} ligne(s), ${submittedResult.totalTTC.toLocaleString('fr-FR')} FCFA TTC) pour ${submittedResult.clientName}. Pouvons-nous finaliser ?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-m bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Confirmer sur WhatsApp ({meta.waAdvisorDisplay})</span>
              </a>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={meta.catalogHref}
              className="w-full sm:w-auto px-5 py-2.5 bg-accent-500 hover:bg-accent-600 text-white font-bold rounded-m text-xs shadow-sm"
            >
              Retour à {meta.catalogLabel}
            </Link>
            <Link
              href={meta.adminHref}
              className="w-full sm:w-auto px-4 py-2.5 border border-neutral-300 dark:border-brand-700 text-neutral-700 dark:text-neutral-300 rounded-m text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-brand-900"
            >
              Ouvrir Espace Gestionnaire {meta.shortLabel}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-brand-900 pb-16">
      <Breadcrumb
        items={[
          { label: meta.catalogLabel, href: meta.catalogHref },
          { label: `Panier isolé · ${meta.shortLabel}` },
        ]}
      />

      {/* Bandeau illustré + Sélecteur strict d'entité */}
      <section className="relative overflow-hidden bg-brand-900 dark:bg-brand-950 text-white border-b border-brand-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SITE_IMAGES.rubonChantier}
          alt="Panier dédié par entité · Groupe Magatte NIANG"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/90 via-brand-900/75 to-brand-900/40 pointer-events-none" />

        <div className="max-w-editorial mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-accent-400 tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                Paniers strictement cloisonnés par entité · Émetteur officiel : {meta.label}
              </span>
              <h1 className="text-2xl sm:text-3xl font-title font-bold text-white mt-1.5 flex items-center gap-2.5">
                <EntityIcon className="w-7 h-7 text-accent-400 shrink-0" />
                <span>Panier {meta.label}</span>
              </h1>
              <p className="text-xs sm:text-sm text-neutral-300 mt-1">{meta.subtitle}</p>
            </div>

            <Link
              href={meta.adminHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-m bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-colors self-start"
            >
              <Lock className="w-3.5 h-3.5 text-accent-400" />
              Espace Gestionnaire {meta.shortLabel}
            </Link>
          </div>

          {/* 3 onglets de paniers totalement indépendants */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(['p2m', 'sbs-industries', 'sbs-logistik'] as CartEntityId[]).map((eid) => {
              const info = ENTITY_META[eid];
              const IconComp = info.icon;
              const active = activeEntity === eid;
              const badgeCount = counts[eid] || 0;
              return (
                <button
                  key={eid}
                  type="button"
                  onClick={() => switchEntityTab(eid)}
                  className={`flex items-center justify-between px-4 py-3 rounded-m border text-left transition-all ${
                    active
                      ? 'bg-white text-neutral-900 border-white shadow-md'
                      : 'bg-brand-950/60 text-neutral-200 border-white/15 hover:bg-brand-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <IconComp
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-accent-600' : 'text-accent-400'
                      }`}
                    />
                    <div className="truncate">
                      <div className="text-xs font-bold truncate">{info.label}</div>
                      <div
                        className={`text-[10px] truncate ${
                          active ? 'text-neutral-500' : 'text-neutral-400'
                        }`}
                      >
                        Panier indépendant
                      </div>
                    </div>
                  </div>
                  <span
                    className={`ml-2 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                      badgeCount > 0
                        ? 'bg-accent-500 text-white'
                        : active
                          ? 'bg-neutral-200 text-neutral-600'
                          : 'bg-white/10 text-neutral-300'
                    }`}
                  >
                    {badgeCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="max-w-editorial mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono font-bold text-accent-500 tracking-wider">
              Sélection active · {meta.label} uniquement
            </span>
            <h2 className="text-xl font-title font-bold text-neutral-900 dark:text-white">
              {isLogistik
                ? 'Équipements & engins sélectionnés pour location'
                : 'Articles sélectionnés'}
            </h2>
          </div>

          {cart.length > 0 && (
            <button
              onClick={handleClear}
              className="text-xs text-red-600 hover:underline flex items-center gap-1 font-semibold self-start md:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Vider le panier {meta.shortLabel}</span>
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="bg-white dark:bg-brand-950 border border-neutral-200 dark:border-brand-700 rounded-l p-12 text-center space-y-4">
            <div className="w-16 h-16 bg-neutral-100 dark:bg-brand-800 rounded-full flex items-center justify-center mx-auto text-neutral-400">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-title font-bold text-neutral-900 dark:text-white">
              Votre panier {meta.shortLabel} est vide
            </h3>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
              Chaque entité dispose de son propre panier isolé. Parcourez {meta.catalogLabel} pour
              ajouter des références à cette entité sans interférer avec les autres.
            </p>
            <div className="pt-2">
              <Link
                href={meta.catalogHref}
                className="inline-flex items-center gap-2 px-6 py-3 bg-accent-500 hover:bg-accent-600 text-white font-bold rounded-m text-sm shadow-sm"
              >
                <span>Explorer {meta.catalogLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LISTE DES ARTICLES DE L'ENTITÉ ACTIVE */}
            <div className="lg:col-span-7 space-y-4">
              {cart.map((item) => {
                const days = isLogistik ? Math.max(1, item.days || 1) : 1;
                const lineTotal = (item.product.indicativePriceFCFA || 0) * item.quantity * days;
                const thumbUrl = item.product.images?.[0];
                return (
                  <div
                    key={item.product.id}
                    className="bg-white dark:bg-brand-950 border border-neutral-200 dark:border-brand-700 rounded-m p-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center shadow-xs"
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-16 h-16 bg-neutral-100 dark:bg-brand-800 rounded-m overflow-hidden shrink-0 border border-neutral-200 dark:border-brand-700">
                        {thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbUrl}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-neutral-400 font-mono text-[10px]">
                            IMG
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-mono text-accent-500 font-bold uppercase tracking-wider">
                            {item.product.category}
                          </span>
                          {item.product.brand && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-brand-800 text-neutral-700 dark:text-neutral-300 font-semibold">
                              {item.product.brand}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-neutral-900 dark:text-white leading-tight truncate">
                          {item.product.name}
                        </h3>
                        <p className="text-[11px] font-mono text-neutral-500">
                          Réf: {item.product.ref} ·{' '}
                          {(item.product.indicativePriceFCFA || 0) > 0
                            ? `${(item.product.indicativePriceFCFA || 0).toLocaleString('fr-FR')} FCFA / ${item.product.unit}`
                            : 'Tarification sur devis'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                      {/* Quantité */}
                      <div className="flex items-center border border-neutral-200 dark:border-brand-700 rounded-m bg-neutral-50 dark:bg-brand-900">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.product.id, item.quantity - 1, days)}
                          className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-brand-800 transition-colors"
                          aria-label="Diminuer la quantité"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={99999}
                          value={item.quantity}
                          onChange={(e) => {
                            const parsed = parseInt(e.target.value, 10);
                            if (!Number.isNaN(parsed) && parsed >= 1) {
                              handleUpdateQty(item.product.id, parsed, days);
                            }
                          }}
                          aria-label="Quantité"
                          className="w-16 px-1 py-1 bg-transparent text-xs font-mono font-bold tabular-nums text-center text-neutral-900 dark:text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.product.id, item.quantity + 1, days)}
                          className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-brand-800 transition-colors"
                          aria-label="Augmenter la quantité"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Durée en jours pour SB-S Logistik */}
                      {isLogistik && (
                        <div className="flex items-center gap-1 border border-amber-300 dark:border-amber-700/60 rounded-m bg-amber-50/70 dark:bg-amber-950/30 px-2 py-1">
                          <Calendar className="w-3 h-3 text-amber-600" />
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={days}
                            onChange={(e) =>
                              handleUpdateQty(
                                item.product.id,
                                item.quantity,
                                Math.max(1, parseInt(e.target.value, 10) || 1)
                              )
                            }
                            aria-label="Durée en jours"
                            className="w-12 bg-transparent text-xs font-mono font-bold text-neutral-900 dark:text-white text-center focus:outline-none"
                          />
                          <span className="text-[10px] font-semibold text-neutral-600 dark:text-neutral-300">
                            j
                          </span>
                        </div>
                      )}

                      <div className="text-right min-w-[100px]">
                        <span className="block text-sm font-bold text-neutral-900 dark:text-white tabular-nums">
                          {lineTotal > 0 ? `${lineTotal.toLocaleString('fr-FR')} F` : 'Sur devis'}
                        </span>
                        <span className="block text-[10px] text-neutral-400">
                          {isLogistik ? `${item.quantity} × ${days} j` : item.product.unit}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUpdateQty(item.product.id, 0)}
                        className="p-1.5 text-neutral-400 hover:text-red-500 transition-colors"
                        title="Retirer du panier"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <Link
                  href={meta.catalogHref}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-500 hover:underline"
                >
                  <span>+ Ajouter d&apos;autres éléments depuis {meta.catalogLabel}</span>
                </Link>
              </div>
            </div>

            {/* RÉCAPITULATIF & ÉMISSION DEVIS / FACTURE PAR L'ENTITÉ */}
            <div className="lg:col-span-5 bg-white dark:bg-brand-950 border border-neutral-200 dark:border-brand-700 rounded-l p-5 space-y-4 sticky top-28 shadow-sm">
              {/* Sélecteur de rôle clair : Émetteur Entité vs Client Visiteur */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-m bg-neutral-100 dark:bg-brand-900 border border-neutral-200 dark:border-brand-800">
                <button
                  type="button"
                  onClick={() => {
                    setActorMode('issuer');
                    setSubmitError('');
                  }}
                  className={`px-2.5 py-2 rounded text-[11px] font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    actorMode === 'issuer'
                      ? 'bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Émetteur {meta.shortLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActorMode('client');
                    setSubmitError('');
                  }}
                  className={`px-2.5 py-2 rounded text-[11px] font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    actorMode === 'client'
                      ? 'bg-accent-500 text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Client / Visiteur</span>
                </button>
              </div>

              <div className="border-b border-neutral-200 dark:border-brand-800 pb-3">
                <h2 className="text-base font-title font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  {actorMode === 'issuer' && docKind === 'invoice' ? (
                    <Receipt className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <FileCheck2 className="w-4 h-4 text-accent-500" />
                  )}
                  <span>
                    {actorMode === 'issuer'
                      ? `Émission Client · ${meta.label}`
                      : `Devis Pro Forma · Émis par ${meta.label}`}
                  </span>
                </h2>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {actorMode === 'issuer'
                    ? `${meta.label} émet ce document officiel vers votre client.`
                    : `Émetteur : ${meta.label} · Destinataire : Client bénéficiaire`}
                </p>
              </div>

              {/* Si mode Émetteur mais non connecté : mini connexion rapide sans quitter /panier */}
              {actorMode === 'issuer' && managerAuth.checked && !managerAuth.authenticated ? (
                <form
                  onSubmit={handleQuickManagerLogin}
                  className="bg-slate-900 text-white border border-sky-500/30 rounded-m p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>Connexion Gestionnaire {meta.shortLabel} requise pour émettre</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Authentifiez-vous ici pour que <strong>{meta.label}</strong> émette directement le Devis Pro Forma ou la Facture (avec mise à jour du stock P2M) sans perdre votre sélection.
                  </p>
                  {loginError && (
                    <div className="p-2 rounded bg-rose-950/70 border border-rose-500/40 text-[11px] text-rose-200">
                      {loginError}
                    </div>
                  )}
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={loginUser}
                      onChange={(e) => setLoginUser(e.target.value)}
                      placeholder="Identifiant (optionnel)"
                      className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                    <input
                      type="password"
                      required
                      value={loginPwd}
                      onChange={(e) => setLoginPwd(e.target.value)}
                      placeholder="Mot de passe gestionnaire *"
                      className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActorMode('client')}
                      className="text-[11px] text-slate-400 hover:text-white underline"
                    >
                      Revenir en mode Client
                    </button>
                    <button
                      type="submit"
                      disabled={loginBusy}
                      className="px-4 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
                    >
                      {loginBusy ? 'Connexion...' : `Déverrouiller ${meta.shortLabel}`}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {/* Choix Devis / Facture quand Gestionnaire connecté */}
                  {actorMode === 'issuer' && managerAuth.authenticated && (
                    <div className="space-y-2.5 bg-sky-50/70 dark:bg-brand-900 border border-sky-200 dark:border-sky-500/30 rounded-m p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-sky-900 dark:text-sky-300">
                          Émetteur connecté : {managerAuth.displayName || meta.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDocKind('quote')}
                          className={`py-1.5 px-2 rounded text-[11px] font-bold border transition-colors ${
                            docKind === 'quote'
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white dark:bg-brand-950 text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-brand-700'
                          }`}
                        >
                          Devis Pro Forma (Hors CA)
                        </button>
                        <button
                          type="button"
                          onClick={() => setDocKind('invoice')}
                          className={`py-1.5 px-2 rounded text-[11px] font-bold border transition-colors ${
                            docKind === 'invoice'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white dark:bg-brand-950 text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-brand-700'
                          }`}
                        >
                          Facture {activeEntity === 'p2m' ? '(− Stock)' : '(Vente)'}
                        </button>
                      </div>

                      {docKind === 'invoice' && (
                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                          <select
                            aria-label="Mode de règlement"
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="px-2 py-1 rounded bg-white dark:bg-brand-950 border border-neutral-300 dark:border-brand-700 text-[11px]"
                          >
                            {['Virement bancaire', 'Wave Business', 'Orange Money', 'Chèque', 'Espèces'].map(
                              (m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              )
                            )}
                          </select>
                          <select
                            aria-label="Statut de la facture"
                            value={invoiceStatus}
                            onChange={(e) =>
                              setInvoiceStatus(e.target.value as 'Émise / À régler' | 'Payée')
                            }
                            className="px-2 py-1 rounded bg-white dark:bg-brand-950 border border-neutral-300 dark:border-brand-700 text-[11px]"
                          >
                            <option value="Émise / À régler">Émise / À régler</option>
                            <option value="Payée">Payée intégralement</option>
                          </select>
                        </div>
                      )}

                      <label className="inline-flex items-center gap-2 text-[11px] text-neutral-700 dark:text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={applyTva}
                          onChange={(e) => setApplyTva(e.target.checked)}
                        />
                        Appliquer TVA 18 % (SYSCOHADA)
                      </label>
                    </div>
                  )}

                  {/* Totaux */}
                  <div className="space-y-2 text-xs font-mono border-b border-neutral-200 dark:border-brand-800 pb-3">
                    <div className="flex justify-between items-center text-neutral-600 dark:text-neutral-300">
                      <span>Sous-total HT :</span>
                      <span className="tabular-nums">
                        {subtotalHT > 0 ? `${subtotalHT.toLocaleString('fr-FR')} FCFA` : 'Sur étude'}
                      </span>
                    </div>
                    {effectiveTvaRate > 0 && (
                      <div className="flex justify-between items-center text-neutral-600 dark:text-neutral-300">
                        <span>TVA (18% Sénégal) :</span>
                        <span className="tabular-nums">
                          {taxAmount > 0 ? `${taxAmount.toLocaleString('fr-FR')} FCFA` : '-'}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-sm font-bold text-neutral-900 dark:text-white pt-1.5 border-t border-neutral-200 dark:border-brand-800">
                      <span>Total TTC :</span>
                      <span className="text-accent-500 text-base tabular-nums">
                        {totalTTC > 0 ? `${totalTTC.toLocaleString('fr-FR')} FCFA` : 'Sur devis'}
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <div className="p-2.5 rounded-m bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                      {submitError}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                      {actorMode === 'issuer'
                        ? 'Coordonnées du client destinataire'
                        : 'Coordonnées du client bénéficiaire'}
                    </h3>

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-0.5">
                        {actorMode === 'issuer' ? 'Nom du client / Destinataire *' : 'Votre nom complet *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={clientData.name}
                        onChange={(e) => setClientData((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Ex: Babacar Seck"
                        className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-0.5">
                        Entreprise / Maître d&apos;ouvrage
                      </label>
                      <input
                        type="text"
                        value={clientData.company}
                        onChange={(e) => setClientData((p) => ({ ...p, company: e.target.value }))}
                        placeholder="Ex: Société BTP Dakar"
                        className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-0.5">
                          {actorMode === 'issuer' ? 'Téléphone / WhatsApp client *' : 'Téléphone *'}
                        </label>
                        <input
                          type="tel"
                          required
                          value={clientData.phone}
                          onChange={(e) => setClientData((p) => ({ ...p, phone: e.target.value }))}
                          placeholder="+221 77 ..."
                          className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-0.5">
                          Email
                        </label>
                        <input
                          type="email"
                          value={clientData.email}
                          onChange={(e) => setClientData((p) => ({ ...p, email: e.target.value }))}
                          placeholder="client@entreprise.sn"
                          className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>
                          {isLogistik ? 'Site de chantier / Déploiement *' : 'Lieu de livraison'}
                        </span>
                      </label>
                      <input
                        type="text"
                        required={isLogistik}
                        value={clientData.deliveryLocation}
                        onChange={(e) =>
                          setClientData((p) => ({ ...p, deliveryLocation: e.target.value }))
                        }
                        placeholder="Ex: Diamniadio, Dakar Plateau, Rufisque..."
                        className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded text-xs"
                      />
                    </div>

                    {isLogistik && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-0.5">
                            Date de début souhaitée
                          </label>
                          <input
                            type="date"
                            value={clientData.startDate}
                            onChange={(e) =>
                              setClientData((p) => ({ ...p, startDate: e.target.value }))
                            }
                            className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-0.5">
                            Priorité / Urgence
                          </label>
                          <select
                            value={clientData.urgency}
                            onChange={(e) =>
                              setClientData((p) => ({ ...p, urgency: e.target.value }))
                            }
                            className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded text-xs"
                          >
                            <option value="Normale">Normale</option>
                            <option value="Urgente">Urgente (&lt; 24h)</option>
                            <option value="Planifiée">Planifiée</option>
                          </select>
                        </div>
                        <label className="col-span-2 flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 pt-0.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={clientData.withOperator}
                            onChange={(e) =>
                              setClientData((p) => ({ ...p, withOperator: e.target.checked }))
                            }
                            className="rounded border-neutral-300 text-accent-500"
                          />
                          <span>Inclure conducteur / opérateur certifié SB-S Logistik</span>
                        </label>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-0.5">
                        Précisions techniques ou observations
                      </label>
                      <textarea
                        rows={2}
                        value={clientData.notes}
                        onChange={(e) => setClientData((p) => ({ ...p, notes: e.target.value }))}
                        placeholder="Contraintes d'accès, horaires de livraison, conditions particulières..."
                        className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded text-xs"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className={`w-full py-2.5 disabled:opacity-60 text-white font-bold rounded-m text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2 mt-1 ${
                        actorMode === 'issuer' && docKind === 'invoice'
                          ? 'bg-emerald-600 hover:bg-emerald-500'
                          : 'bg-accent-500 hover:bg-accent-600'
                      }`}
                    >
                      <span>
                        {submitting
                          ? 'Enregistrement en cours...'
                          : actorMode === 'issuer'
                            ? docKind === 'invoice'
                              ? `Émettre la Facture ${meta.shortLabel}${
                                  activeEntity === 'p2m' ? ' & Déduire Stock' : ''
                                }`
                              : `Émettre le Devis Pro Forma ${meta.shortLabel}`
                            : `Générer mon Devis Pro Forma · Émis par ${meta.shortLabel}`}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {(() => {
                      const waLines = cart.map((item, idx) => {
                        const d = isLogistik ? Math.max(1, item.days || 1) : 1;
                        const unitPrice = item.product.indicativePriceFCFA || 0;
                        const lineTot = unitPrice * item.quantity * d;
                        const qtyText = isLogistik
                          ? `Qté : ${item.quantity} × ${d} j`
                          : `Qté : ${item.quantity} ${item.product.unit || 'u'}`;
                        const priceText =
                          unitPrice > 0
                            ? ` — ${lineTot.toLocaleString('fr-FR')} FCFA`
                            : ' (Sur devis)';
                        return `${idx + 1}. ${item.product.name} (${item.product.ref}) · ${qtyText}${priceText}`;
                      });

                      if (actorMode === 'issuer' && managerAuth.authenticated) {
                        const targetDigits = normalizePhoneForWa(
                          clientData.whatsapp || clientData.phone
                        );
                        const issuerWaText = `Bonjour ${clientData.name || 'Madame / Monsieur'},\nVoici votre ${
                          docKind === 'invoice' ? 'proposition de facture' : 'Devis Pro Forma'
                        } émis par ${meta.label} :\n\n${waLines.join('\n')}${
                          totalTTC > 0
                            ? `\n\nTotal TTC : ${totalTTC.toLocaleString('fr-FR')} FCFA`
                            : ''
                        }\nLieu de livraison : ${clientData.deliveryLocation || 'Dakar'}${
                          clientData.notes ? `\nObservations : ${clientData.notes}` : ''
                        }\n\nCordialement,\n${meta.label} — Écosystème Magatte Niang`;

                        return (
                          <div className="pt-1.5">
                            <a
                              href={
                                targetDigits
                                  ? `https://wa.me/${targetDigits}?text=${encodeURIComponent(issuerWaText)}`
                                  : `https://wa.me/?text=${encodeURIComponent(issuerWaText)}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-m text-xs shadow-sm transition-colors flex items-center justify-center gap-2"
                            >
                              <MessageCircle className="w-4 h-4" />
                              <span>
                                Envoyer la proposition au client sur WhatsApp
                                {clientData.phone ? ` (${clientData.phone})` : ''}
                              </span>
                            </a>
                          </div>
                        );
                      }

                      const clientWaText = `Bonjour ${meta.waAdvisorContact}, je souhaite recevoir un Devis Pro Forma émis par ${meta.label} pour :\n\n${waLines.join(
                        '\n'
                      )}${
                        totalTTC > 0
                          ? `\n\nTotal estimé TTC : ${totalTTC.toLocaleString('fr-FR')} FCFA`
                          : ''
                      }\n\nClient bénéficiaire : ${clientData.name || 'Client'}${
                        clientData.company ? ` (${clientData.company})` : ''
                      }\nTéléphone : ${clientData.phone || ''}\nLieu de livraison / Chantier : ${
                        clientData.deliveryLocation || 'Dakar'
                      }${clientData.startDate ? `\nDate souhaitée : ${clientData.startDate}` : ''}${
                        clientData.notes ? `\nPrécisions : ${clientData.notes}` : ''
                      }`;

                      return (
                        <div className="pt-1.5">
                          <div className="relative flex py-1 items-center">
                            <div className="flex-grow border-t border-neutral-200 dark:border-brand-700" />
                            <span className="flex-shrink mx-2 text-[10px] uppercase font-mono text-neutral-400">
                              ou échange direct WhatsApp
                            </span>
                            <div className="flex-grow border-t border-neutral-200 dark:border-brand-700" />
                          </div>

                          <a
                            href={`https://wa.me/${meta.waAdvisorPhone}?text=${encodeURIComponent(clientWaText)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-m text-xs shadow-sm transition-colors flex items-center justify-center gap-2 mt-1"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>
                              Contacter {meta.waAdvisorContact} ({meta.waAdvisorDisplay})
                            </span>
                          </a>
                        </div>
                      );
                    })()}
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PanierPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-neutral-50 dark:bg-brand-900 flex items-center justify-center text-sm text-neutral-500">
          Chargement du panier isolé...
        </div>
      }
    >
      <PanierIsolateContent />
    </Suspense>
  );
}
