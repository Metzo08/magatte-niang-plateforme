'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Users,
  Image as ImageIcon,
  FileText,
  FolderKanban,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Printer,
  X,
  RefreshCw,
  Database,
  Save,
  ArrowRightCircle,
  FileCheck2,
} from 'lucide-react';

export type UnifiedEntityId =
  | 'serma-btp'
  | 'sbs-group'
  | 'sbs-labo'
  | 'sbs-industries'
  | 'sbs-logistik'
  | 'p2m'
  | 'pgt';

type SubTab = 'records' | 'clients' | 'photos' | 'quotes' | 'invoices';

export interface WorkspaceItem {
  id: string;
  entityId: UnifiedEntityId;
  recordType: 'client' | 'photo' | 'quote' | 'invoice' | 'cost_item' | 'expense' | 'record';
  title: string;
  code: string;
  status: string;
  data: Record<string, any>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface InvoiceLine {
  description: string;
  qty: number;
  unit: string;
  unitPrice: number;
}

const ENTITY_META: Record<
  UnifiedEntityId,
  { name: string; recordLabel: string; categories: string[]; accent: string }
> = {
  'serma-btp': {
    name: 'SERMA BTP',
    recordLabel: 'Études & Dossiers BIM',
    categories: [
      'Modélisation 3D / BIM',
      'Note de calcul Eurocodes / DTU',
      'Dimensionnement fondations',
      'Plans d’exécution Gros Œuvre',
      'Audit / Expertise technique',
    ],
    accent: 'bg-indigo-600 hover:bg-indigo-500',
  },
  'sbs-group': {
    name: 'SB-S GROUP',
    recordLabel: 'Chantiers & Travaux',
    categories: [
      'Bâtiment / Gros œuvre',
      'Génie Civil / Ouvrage d’art',
      'VRD & Infrastructures',
      'Réhabilitation & Second œuvre',
      'Approvisionnement chantier',
    ],
    accent: 'bg-emerald-600 hover:bg-emerald-500',
  },
  'sbs-labo': {
    name: 'SB-S LABO',
    recordLabel: 'Essais & PV C2 / A3',
    categories: [
      'Forage hydraulique & carottage',
      'Limites d’Atterberg (Casagrande)',
      'Écrasement béton / Formulation',
      'Essais CBR / Proctor / Œdométrie',
      'Los Angeles / Micro Deval / Granulo',
      'Essai in-situ (Pressiomètre, Pénétro)',
    ],
    accent: 'bg-cyan-600 hover:bg-cyan-500',
  },
  'sbs-industries': {
    name: 'SB-S INDUSTRIES',
    recordLabel: 'Production & Commandes Usine',
    categories: [
      'Béton Prêt à l’Emploi (BPE)',
      'Briques & Agglos',
      'Pavés & Bordures',
      'Dalots & Préfabriqués',
      'Maintenance usine Mbao',
    ],
    accent: 'bg-amber-600 hover:bg-amber-500',
  },
  'sbs-logistik': {
    name: 'SB-S LOGISTIK',
    recordLabel: 'Missions Flotte & Engins',
    categories: [
      'Location Grue / Levage',
      'Pompe à béton / Toupie',
      'Terrassement & Bennes',
      'Transport convoi exceptionnel',
      'Maintenance préventive flotte',
    ],
    accent: 'bg-sky-600 hover:bg-sky-500',
  },
  p2m: {
    name: 'P2M SHOWROOM',
    recordLabel: 'Commandes & Projets Showroom',
    categories: [
      'Carrelage Grès Cérame / Porcelaine',
      'Sanitaires & Robinetterie',
      'Décoration & Second œuvre',
      'Livraison chantier',
      'Réapprovisionnement stock',
    ],
    accent: 'bg-rose-600 hover:bg-rose-500',
  },
  pgt: {
    name: 'PGT',
    recordLabel: 'Dossiers Sourcing & Transit',
    categories: [
      'Sourcing Dubaï / Ajman',
      'Sourcing Europe / Turquie / Chine',
      'Conteneur maritime & Fret',
      'Transit & Dédouanement Dakar',
      'Import équipements BTP',
    ],
    accent: 'bg-purple-600 hover:bg-purple-500',
  },
};

const PHOTO_CATEGORIES = [
  'Chantier',
  'Réalisation',
  'Produit / Matériau',
  'Équipement / Engin',
  'Essai Laboratoire',
  'Showroom',
  'Équipe / Institutionnel',
];

const formatFCFA = (n: number) =>
  `${Math.round(Number(n) || 0).toLocaleString('fr-FR')} FCFA`;

/** Compresse une image côté navigateur (max 1200px, JPEG 0.82) pour garantir un upload rapide & fiable sur Vercel */
async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.size <= 450 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          const nextName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
          resolve(new File([blob], nextName, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

interface UnifiedEntityCrudWorkspaceProps {
  entityId: UnifiedEntityId;
  initialTab?: SubTab;
  compact?: boolean;
}

export function UnifiedEntityCrudWorkspace({
  entityId,
  initialTab = 'records',
  compact = false,
}: UnifiedEntityCrudWorkspaceProps) {
  const meta = ENTITY_META[entityId];
  const [subTab, setSubTab] = useState<SubTab>(initialTab);
  const [items, setItems] = useState<WorkspaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dbOfflineMode, setDbOfflineMode] = useState(false);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceItem | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkspaceItem | null>(null);

  // Record form
  const [recTitle, setRecTitle] = useState('');
  const [recCode, setRecCode] = useState('');
  const [recCategory, setRecCategory] = useState(meta.categories[0]);
  const [recClient, setRecClient] = useState('');
  const [recStatus, setRecStatus] = useState('En cours');
  const [recAmount, setRecAmount] = useState('0');
  const [recLocation, setRecLocation] = useState('Dakar');
  const [recNotes, setRecNotes] = useState('');
  const [recPhotoUrl, setRecPhotoUrl] = useState('');

  // Client form
  const [cliName, setCliName] = useState('');
  const [cliCompany, setCliCompany] = useState('');
  const [cliPhone, setCliPhone] = useState('');
  const [cliEmail, setCliEmail] = useState('');
  const [cliCity, setCliCity] = useState('Dakar');
  const [cliNinea, setCliNinea] = useState('');
  const [cliCategory, setCliCategory] = useState('Entreprise BTP');
  const [cliNotes, setCliNotes] = useState('');

  // Photo form
  const [phoTitle, setPhoTitle] = useState('');
  const [phoCategory, setPhoCategory] = useState(PHOTO_CATEGORIES[0]);
  const [phoUrl, setPhoUrl] = useState('');
  const [phoDescription, setPhoDescription] = useState('');
  const [phoPublished, setPhoPublished] = useState(true);

  // Invoice form
  const [invDocType, setInvDocType] = useState<'Facture' | 'Devis'>('Facture');
  const [invTitle, setInvTitle] = useState('');
  const [invCode, setInvCode] = useState('');
  const [invClientName, setInvClientName] = useState('');
  const [invClientPhone, setInvClientPhone] = useState('');
  const [invStatus, setInvStatus] = useState('Brouillon');
  const [invPaymentMethod, setInvPaymentMethod] = useState('Virement bancaire');
  const [invApplyTva, setInvApplyTva] = useState(true);
  const [invNotes, setInvNotes] = useState('');
  const [invLines, setInvLines] = useState<InvoiceLine[]>([
    { description: '', qty: 1, unit: 'Forfait', unitPrice: 0 },
  ]);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  };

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

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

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
      notify('err', err.message || 'Erreur de chargement des données.');
    } finally {
      setLoading(false);
    }
  }, [entityId, readLocalCache, writeLocalCache]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const records = useMemo(() => items.filter((i) => i.recordType === 'record'), [items]);
  const clients = useMemo(() => items.filter((i) => i.recordType === 'client'), [items]);
  const photos = useMemo(() => items.filter((i) => i.recordType === 'photo'), [items]);
  const quotes = useMemo(
    () =>
      items.filter(
        (i) => i.recordType === 'quote' || (i.recordType === 'invoice' && i.data?.docType === 'Devis')
      ),
    [items]
  );
  const invoices = useMemo(
    () => items.filter((i) => i.recordType === 'invoice' && i.data?.docType !== 'Devis'),
    [items]
  );

  const totalRevenue = useMemo(
    () =>
      invoices
        .filter((inv) => inv.status !== 'Annulée')
        .reduce((s, inv) => s + (Number(inv.data?.totalTTC) || 0), 0),
    [invoices]
  );

  const filterList = (list: WorkspaceItem[]) => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.code || '').toLowerCase().includes(q) ||
        (i.status || '').toLowerCase().includes(q) ||
        JSON.stringify(i.data || {}).toLowerCase().includes(q)
    );
  };

  const handleUploadPhotoFile = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    setUploading(true);
    try {
      const compressed = await compressImageFile(file);
      const fd = new FormData();
      fd.append('file', compressed);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Échec d'envoi de l'image.");
      }
      onDone(data.url);
      notify('ok', 'Photo téléversée avec succès.');
    } catch (err: any) {
      notify('err', err.message || "Erreur lors de l'envoi de la photo.");
    } finally {
      setUploading(false);
    }
  };

  const openCreateModal = (tab: SubTab = subTab) => {
    setSubTab(tab);
    setEditingItem(null);
    if (tab === 'records') {
      setRecTitle('');
      setRecCode('');
      setRecCategory(meta.categories[0]);
      setRecClient('');
      setRecStatus('En cours');
      setRecAmount('0');
      setRecLocation('Dakar');
      setRecNotes('');
      setRecPhotoUrl('');
    } else if (tab === 'clients') {
      setCliName('');
      setCliCompany('');
      setCliPhone('');
      setCliEmail('');
      setCliCity('Dakar');
      setCliNinea('');
      setCliCategory('Entreprise BTP');
      setCliNotes('');
    } else if (tab === 'photos') {
      setPhoTitle('');
      setPhoCategory(PHOTO_CATEGORIES[0]);
      setPhoUrl('');
      setPhoDescription('');
      setPhoPublished(true);
    } else if (tab === 'quotes' || tab === 'invoices') {
      const isQuote = tab === 'quotes';
      setInvDocType(isQuote ? 'Devis' : 'Facture');
      setInvTitle('');
      setInvCode('');
      setInvClientName('');
      setInvClientPhone('');
      setInvStatus(isQuote ? 'En attente' : 'Brouillon');
      setInvPaymentMethod('Virement bancaire');
      setInvApplyTva(true);
      setInvNotes('');
      setInvLines([{ description: '', qty: 1, unit: 'Forfait', unitPrice: 0 }]);
    }
    setModalOpen(true);
  };

  const openEditModal = (item: WorkspaceItem) => {
    setEditingItem(item);
    const d = item.data || {};
    if (item.recordType === 'record') {
      setSubTab('records');
      setRecTitle(item.title);
      setRecCode(item.code || '');
      setRecCategory(d.category || meta.categories[0]);
      setRecClient(d.client || '');
      setRecStatus(item.status || 'En cours');
      setRecAmount(String(d.amountFCFA || 0));
      setRecLocation(d.location || 'Dakar');
      setRecNotes(d.notes || '');
      setRecPhotoUrl(d.photoUrl || '');
    } else if (item.recordType === 'client') {
      setSubTab('clients');
      setCliName(item.title);
      setCliCompany(d.company || '');
      setCliPhone(d.phone || '');
      setCliEmail(d.email || '');
      setCliCity(d.city || 'Dakar');
      setCliNinea(d.ninea || '');
      setCliCategory(d.category || 'Entreprise BTP');
      setCliNotes(d.notes || '');
    } else if (item.recordType === 'photo') {
      setSubTab('photos');
      setPhoTitle(item.title);
      setPhoCategory(d.category || PHOTO_CATEGORIES[0]);
      setPhoUrl(d.imageUrl || '');
      setPhoDescription(d.description || '');
      setPhoPublished(d.published !== false);
    } else if (item.recordType === 'quote' || item.recordType === 'invoice') {
      const isQuote = item.recordType === 'quote' || d.docType === 'Devis';
      setSubTab(isQuote ? 'quotes' : 'invoices');
      setInvDocType(isQuote ? 'Devis' : 'Facture');
      setInvTitle(item.title);
      setInvCode(item.code || '');
      setInvClientName(d.clientName || '');
      setInvClientPhone(d.clientPhone || '');
      setInvStatus(item.status || (isQuote ? 'En attente' : 'Brouillon'));
      setInvPaymentMethod(d.paymentMethod || 'Virement bancaire');
      setInvApplyTva(d.applyTva !== false);
      setInvNotes(d.notes || '');
      setInvLines(
        Array.isArray(d.lines) && d.lines.length > 0
          ? d.lines
          : [{ description: '', qty: 1, unit: 'Forfait', unitPrice: 0 }]
      );
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let payload: Record<string, any> = {};
      if (subTab === 'records') {
        if (!recTitle.trim()) throw new Error('Le titre du dossier est requis.');
        payload = {
          recordType: 'record',
          title: recTitle.trim(),
          code: recCode.trim(),
          status: recStatus,
          data: {
            category: recCategory,
            client: recClient.trim(),
            amountFCFA: Number(recAmount) || 0,
            location: recLocation.trim(),
            notes: recNotes.trim(),
            photoUrl: recPhotoUrl.trim(),
          },
        };
      } else if (subTab === 'clients') {
        if (!cliName.trim()) throw new Error('Le nom du client est requis.');
        payload = {
          recordType: 'client',
          title: cliName.trim(),
          status: 'Actif',
          data: {
            company: cliCompany.trim(),
            phone: cliPhone.trim(),
            email: cliEmail.trim(),
            city: cliCity.trim(),
            ninea: cliNinea.trim(),
            category: cliCategory,
            notes: cliNotes.trim(),
          },
        };
      } else if (subTab === 'photos') {
        if (!phoTitle.trim()) throw new Error('Le titre de la photo est requis.');
        if (!phoUrl.trim()) throw new Error('Veuillez téléverser une photo ou coller une URL.');
        payload = {
          recordType: 'photo',
          title: phoTitle.trim(),
          status: phoPublished ? 'Publiée' : 'Masquée',
          data: {
            category: phoCategory,
            imageUrl: phoUrl.trim(),
            description: phoDescription.trim(),
            published: phoPublished,
          },
        };
      } else if (subTab === 'quotes' || subTab === 'invoices') {
        if (!invClientName.trim()) throw new Error('Le nom du client est requis.');
        const cleanLines = invLines.filter((l) => l.description.trim());
        if (cleanLines.length === 0) {
          throw new Error('Ajoutez au moins une ligne de prestation.');
        }
        const effectiveDocType = subTab === 'quotes' ? 'Devis' : invDocType;
        const subtotalHT = cleanLines.reduce(
          (sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
          0
        );
        const tvaAmount = invApplyTva ? Math.round(subtotalHT * 0.18) : 0;
        const totalTTC = subtotalHT + tvaAmount;
        const computedTitle =
          invTitle.trim() || `${effectiveDocType} — ${invClientName.trim()}`;
        payload = {
          recordType: editingItem
            ? editingItem.recordType
            : effectiveDocType === 'Devis'
            ? 'quote'
            : 'invoice',
          title: computedTitle,
          code: invCode.trim(),
          status: invStatus,
          data: {
            docType: effectiveDocType,
            clientName: invClientName.trim(),
            clientPhone: invClientPhone.trim(),
            paymentMethod: invPaymentMethod,
            applyTva: invApplyTva,
            subtotalHT,
            tvaAmount,
            totalTTC,
            notes: invNotes.trim(),
            lines: cleanLines,
          },
        };
      }

      const method = editingItem ? 'PUT' : 'POST';
      const body = editingItem ? { ...payload, id: editingItem.id } : payload;
      const res = await fetch(`/api/entity-workspace/${entityId}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const resData = await res.json().catch(() => ({}));

      if (!res.ok) {
        // En mode sans PostgreSQL sur serverless, si un PUT touche une autre instance Lambda (404), on persiste localement
        if (editingItem && dbOfflineMode && res.status === 404) {
          const localUpdated: WorkspaceItem = {
            ...editingItem,
            title: payload.title ?? editingItem.title,
            code: payload.code || editingItem.code,
            status: payload.status ?? editingItem.status,
            data: { ...(editingItem.data || {}), ...(payload.data || {}) },
            updatedAt: new Date().toISOString(),
          };
          setItems((prev) => {
            const next = prev.map((it) => (it.id === editingItem.id ? localUpdated : it));
            writeLocalCache(next);
            return next;
          });
          notify('ok', 'Modification enregistrée.');
          setModalOpen(false);
          setEditingItem(null);
          return;
        }
        throw new Error(resData.error || 'Enregistrement impossible.');
      }

      if (resData.dbOfflineMode) setDbOfflineMode(true);

      if (editingItem) {
        setItems((prev) => {
          const next = prev.map((it) => (it.id === editingItem.id ? resData.item : it));
          writeLocalCache(next);
          return next;
        });
        notify('ok', 'Modification enregistrée avec succès.');
      } else {
        setItems((prev) => {
          const next = [resData.item, ...prev];
          writeLocalCache(next);
          return next;
        });
        notify('ok', 'Élément créé et enregistré avec succès.');
      }
      setModalOpen(false);
      setEditingItem(null);
    } catch (err: any) {
      notify('err', err.message || 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/entity-workspace/${entityId}?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: 'DELETE' }
      );
      if (!res.ok && !dbOfflineMode) throw new Error('Suppression impossible.');
      setItems((prev) => {
        const next = prev.filter((it) => it.id !== deleteTarget.id);
        writeLocalCache(next);
        return next;
      });
      notify('ok', `"${deleteTarget.title}" supprimé.`);
      setDeleteTarget(null);
    } catch (err: any) {
      notify('err', err.message || 'Erreur de suppression.');
    } finally {
      setSaving(false);
    }
  };

  const convertQuoteToInvoice = async (quote: WorkspaceItem) => {
    setSaving(true);
    try {
      const qData = quote.data || {};
      const lines: InvoiceLine[] = Array.isArray(qData.lines) ? qData.lines : [];
      const res = await fetch(`/api/entity-workspace/${entityId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recordType: 'invoice',
          title: quote.title.replace(/^Devis\b/i, 'Facture'),
          status: 'Émise / À régler',
          data: {
            ...qData,
            docType: 'Facture',
            sourceQuoteId: quote.id,
            sourceQuoteCode: quote.code,
            lines,
          },
        }),
      });
      const created = await res.json();
      if (!res.ok) throw new Error(created.error || 'Conversion impossible.');

      await fetch(`/api/entity-workspace/${entityId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: quote.id,
          status: 'Converti en Facture',
          data: { ...(quote.data || {}), convertedInvoiceCode: created.item?.code },
        }),
      });

      await loadWorkspace();
      setSubTab('invoices');
      notify('ok', `Devis ${quote.code} converti en Facture.`);
    } catch (err: any) {
      notify('err', err?.message || 'Erreur lors de la conversion.');
    } finally {
      setSaving(false);
    }
  };

  const printInvoice = (inv: WorkspaceItem) => {
    const d = inv.data || {};
    const lines: InvoiceLine[] = Array.isArray(d.lines) ? d.lines : [];
    const docType = d.docType === 'Devis' ? 'DEVIS / PRO FORMA' : 'FACTURE';
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${inv.code} — ${meta.name}</title>
    <style>
      body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;margin:28px;font-size:12px}
      .hdr{display:flex;justify-content:space-between;border-bottom:3px solid #064e3b;padding-bottom:12px;margin-bottom:18px}
      h1{margin:0;color:#064e3b;font-size:20px} .sub{color:#475569;font-size:11px;margin-top:4px}
      .box{background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:6px;margin-bottom:16px}
      table{width:100%;border-collapse:collapse;margin-bottom:16px}
      th{background:#0f172a;color:#fff;padding:8px;text-align:left;font-size:11px}
      td{border-bottom:1px solid #e2e8f0;padding:8px} .r{text-align:right}
      .tot{width:300px;margin-left:auto;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden}
      .tot div{display:flex;justify-content:space-between;padding:7px 12px;border-bottom:1px solid #e2e8f0}
      .tot .ttc{background:#064e3b;color:#fff;font-weight:700;font-size:14px}
      @media print{button{display:none}}
    </style></head><body>
      <div class="hdr">
        <div><h1>${meta.name}</h1><div class="sub">Écosystème Magatte Niang · Dakar, Sénégal<br>www.magatteniang-expert.sn</div></div>
        <div style="text-align:right"><div style="font-size:16px;font-weight:700;color:#064e3b">${docType}</div><div>N° <strong>${inv.code}</strong></div><div>Date : ${new Date(inv.createdAt).toLocaleDateString('fr-FR')}</div><div>Statut : ${inv.status}</div></div>
      </div>
      <div class="box"><strong>Client :</strong> ${d.clientName || '—'} ${d.clientPhone ? `· Tél. ${d.clientPhone}` : ''}<br><strong>Objet :</strong> ${inv.title}<br><strong>Règlement :</strong> ${d.paymentMethod || 'Virement bancaire'}</div>
      <table><thead><tr><th>Désignation</th><th class="r">Qté</th><th>Unité</th><th class="r">P.U. (FCFA)</th><th class="r">Total HT</th></tr></thead><tbody>
      ${lines.map((l) => `<tr><td>${l.description}</td><td class="r">${l.qty}</td><td>${l.unit}</td><td class="r">${(Number(l.unitPrice) || 0).toLocaleString('fr-FR')}</td><td class="r"><strong>${((Number(l.qty) || 0) * (Number(l.unitPrice) || 0)).toLocaleString('fr-FR')}</strong></td></tr>`).join('')}
      </tbody></table>
      <div class="tot">
        <div><span>Total HT</span><span>${formatFCFA(d.subtotalHT || 0)}</span></div>
        ${d.applyTva !== false ? `<div><span>TVA (18 %)</span><span>${formatFCFA(d.tvaAmount || 0)}</span></div>` : ''}
        <div class="ttc"><span>NET À PAYER</span><span>${formatFCFA(d.totalTTC || 0)}</span></div>
      </div>
      ${d.notes ? `<p style="margin-top:14px;color:#475569"><strong>Notes :</strong> ${d.notes}</p>` : ''}
      <div style="margin-top:32px;text-align:right"><button onclick="window.print()" style="padding:10px 18px;background:#064e3b;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:700">Imprimer / Enregistrer en PDF</button></div>
    </body></html>`);
    w.document.close();
  };

  const subtotalDraft = invLines.reduce(
    (s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
    0
  );
  const tvaDraft = invApplyTva ? Math.round(subtotalDraft * 0.18) : 0;
  const ttcDraft = subtotalDraft + tvaDraft;

  const inputCls =
    'w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500';
  const labelCls = 'block text-xs font-semibold text-slate-300 mb-1';

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Toast */}
      {toast && (
        <div
          className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-semibold ${
            toast.type === 'ok'
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/80 border-rose-500/40 text-rose-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            )}
            {toast.text}
          </span>
          <button onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header bar + KPIs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              Espace de travail complet — {meta.name}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Ajouter, modifier et supprimer vos dossiers, clients, photos et factures SYSCOHADA en temps réel.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                dbOfflineMode
                  ? 'bg-amber-950/70 border-amber-500/40 text-amber-300'
                  : 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${dbOfflineMode ? 'bg-amber-400' : 'bg-emerald-400'}`} />
              {dbOfflineMode ? 'Mode local (configurez DATABASE_URL)' : 'Base PostgreSQL active'}
            </span>
            <button
              onClick={loadWorkspace}
              disabled={loading}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
              title="Actualiser"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 4 KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
            <div className="text-[11px] text-slate-400">{meta.recordLabel}</div>
            <div className="text-xl font-black text-white mt-0.5">{records.length}</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
            <div className="text-[11px] text-slate-400">Clients enregistrés</div>
            <div className="text-xl font-black text-emerald-400 mt-0.5">{clients.length}</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
            <div className="text-[11px] text-slate-400">Photos & Médias</div>
            <div className="text-xl font-black text-sky-400 mt-0.5">{photos.length}</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
            <div className="text-[11px] text-slate-400">Facturation ({invoices.length} doc.)</div>
            <div className="text-base sm:text-lg font-black text-amber-400 mt-0.5 truncate">
              {formatFCFA(totalRevenue)}
            </div>
          </div>
        </div>

        {/* Sub-tabs + search + add button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'records', label: meta.recordLabel, icon: FolderKanban, count: records.length },
                { id: 'clients', label: 'Clients', icon: Users, count: clients.length },
                { id: 'photos', label: 'Photos & Galerie', icon: ImageIcon, count: photos.length },
                { id: 'quotes', label: 'Devis (Séparés)', icon: FileCheck2, count: quotes.length },
                { id: 'invoices', label: 'Factures', icon: FileText, count: invoices.length },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    active
                      ? 'bg-emerald-600 text-white shadow'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-black/25 text-[10px]">{t.count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              onClick={() => openCreateModal(subTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shrink-0 ${meta.accent}`}
            >
              <Plus className="w-4 h-4" />
              Ajouter
            </button>
          </div>
        </div>
      </div>

      {/* Content area */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Chargement de l’espace {meta.name}...
          </div>
        ) : subTab === 'records' ? (
          filterList(records).length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-slate-400">Aucun dossier enregistré pour le moment.</p>
              <button
                onClick={() => openCreateModal('records')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.accent}`}
              >
                <Plus className="w-4 h-4" /> Créer le premier dossier
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-3">Réf.</th>
                    <th className="py-2.5 pr-3">Dossier / Données</th>
                    <th className="py-2.5 pr-3">Client / Lieu</th>
                    <th className="py-2.5 pr-3">Montant</th>
                    <th className="py-2.5 pr-3">Statut</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filterList(records).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-800/40">
                      <td className="py-3 pr-3 font-mono text-emerald-400 whitespace-nowrap">{r.code}</td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          {r.data?.photoUrl && (
                            <img
                              src={r.data.photoUrl}
                              alt={r.title}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
                            />
                          )}
                          <div>
                            <div className="font-bold text-white">{r.title}</div>
                            <div className="text-[11px] text-slate-400">{r.data?.category || 'Général'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-slate-300">
                        <div>{r.data?.client || '—'}</div>
                        <div className="text-[11px] text-slate-500">{r.data?.location || ''}</div>
                      </td>
                      <td className="py-3 pr-3 font-semibold text-amber-300 whitespace-nowrap">
                        {Number(r.data?.amountFCFA) > 0 ? formatFCFA(r.data.amountFCFA) : '—'}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-emerald-300 border border-slate-700">
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEditModal(r)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300 mr-1.5"
                          title="Modifier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(r)}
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
          )
        ) : subTab === 'clients' ? (
          filterList(clients).length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-slate-400">Aucun client enregistré pour {meta.name}.</p>
              <button
                onClick={() => openCreateModal('clients')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.accent}`}
              >
                <Plus className="w-4 h-4" /> Ajouter un client
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-3">Code</th>
                    <th className="py-2.5 pr-3">Client / Société</th>
                    <th className="py-2.5 pr-3">Téléphone & Email</th>
                    <th className="py-2.5 pr-3">Ville / NINEA</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filterList(clients).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/40">
                      <td className="py-3 pr-3 font-mono text-emerald-400 whitespace-nowrap">{c.code}</td>
                      <td className="py-3 pr-3">
                        <div className="font-bold text-white">{c.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {c.data?.company || c.data?.category || 'Client'}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-slate-300">
                        <div>{c.data?.phone || '—'}</div>
                        <div className="text-[11px] text-slate-500">{c.data?.email || ''}</div>
                      </td>
                      <td className="py-3 pr-3 text-slate-300">
                        <div>{c.data?.city || 'Dakar'}</div>
                        <div className="text-[11px] text-slate-500">{c.data?.ninea ? `NINEA: ${c.data.ninea}` : ''}</div>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEditModal(c)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300 mr-1.5"
                          title="Modifier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(c)}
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
          )
        ) : subTab === 'photos' ? (
          filterList(photos).length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-slate-400">Aucune photo ajoutée dans la galerie de {meta.name}.</p>
              <button
                onClick={() => openCreateModal('photos')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.accent}`}
              >
                <Upload className="w-4 h-4" /> Téléverser une photo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filterList(photos).map((p) => (
                <div
                  key={p.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="relative h-44 bg-slate-900">
                    <img
                      src={p.data?.imageUrl}
                      alt={p.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-bold text-emerald-300">
                      {p.data?.category || 'Galerie'}
                    </span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-white line-clamp-1">{p.title}</div>
                      {p.data?.description && (
                        <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">{p.data.description}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="text-[10px] text-slate-500 font-mono">{p.code}</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300"
                          title="Modifier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : subTab === 'quotes' ? (
          filterList(quotes).length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-slate-400">
                Aucun devis créé pour {meta.name}. Les devis restent séparés des factures et exclus du CA.
              </p>
              <button
                onClick={() => openCreateModal('quotes')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.accent}`}
              >
                <Plus className="w-4 h-4" /> Créer un devis
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-3">N° Devis</th>
                    <th className="py-2.5 pr-3">Objet</th>
                    <th className="py-2.5 pr-3">Client</th>
                    <th className="py-2.5 pr-3">Montant TTC</th>
                    <th className="py-2.5 pr-3">Statut</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filterList(quotes).map((q) => (
                    <tr key={q.id} className="hover:bg-slate-800/40">
                      <td className="py-3 pr-3 font-mono text-amber-300 whitespace-nowrap">{q.code}</td>
                      <td className="py-3 pr-3">
                        <span className="inline-block px-1.5 py-0.5 rounded bg-amber-500/15 text-[10px] font-bold text-amber-300 mr-1.5">
                          Devis
                        </span>
                        <span className="font-bold text-white">{q.title}</span>
                      </td>
                      <td className="py-3 pr-3 text-slate-300">
                        <div>{q.data?.clientName || '—'}</div>
                        <div className="text-[11px] text-slate-500">{q.data?.clientPhone || ''}</div>
                      </td>
                      <td className="py-3 pr-3 font-extrabold text-white whitespace-nowrap">
                        {formatFCFA(q.data?.totalTTC || 0)}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-amber-300 border border-slate-700">
                          {q.status}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {q.status !== 'Converti en Facture' && (
                          <button
                            onClick={() => convertQuoteToInvoice(q)}
                            disabled={saving}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold mr-1.5"
                            title="Client achète → Convertir en Facture"
                          >
                            <ArrowRightCircle className="w-3 h-3" /> Facturer
                          </button>
                        )}
                        <button
                          onClick={() => printInvoice(q)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/30 text-emerald-300 mr-1.5"
                          title="Imprimer Devis / PDF"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(q)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300 mr-1.5"
                          title="Modifier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(q)}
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
          )
        ) : filterList(invoices).length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm text-slate-400">Aucune facture créée pour {meta.name}.</p>
            <button
              onClick={() => openCreateModal('invoices')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.accent}`}
            >
              <Plus className="w-4 h-4" /> Créer une facture
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Numéro</th>
                  <th className="py-2.5 pr-3">Type & Objet</th>
                  <th className="py-2.5 pr-3">Client</th>
                  <th className="py-2.5 pr-3">Total TTC</th>
                  <th className="py-2.5 pr-3">Statut</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filterList(invoices).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-800/40">
                    <td className="py-3 pr-3 font-mono text-emerald-400 whitespace-nowrap">{inv.code}</td>
                    <td className="py-3 pr-3">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-amber-300 mr-1.5">
                        {inv.data?.docType || 'Facture'}
                      </span>
                      <span className="font-bold text-white">{inv.title}</span>
                    </td>
                    <td className="py-3 pr-3 text-slate-300">
                      <div>{inv.data?.clientName || '—'}</div>
                      <div className="text-[11px] text-slate-500">{inv.data?.clientPhone || ''}</div>
                    </td>
                    <td className="py-3 pr-3 font-extrabold text-white whitespace-nowrap">
                      {formatFCFA(inv.data?.totalTTC || 0)}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-emerald-300 border border-slate-700">
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => printInvoice(inv)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/30 text-emerald-300 mr-1.5"
                        title="Imprimer / PDF"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openEditModal(inv)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 text-blue-300 mr-1.5"
                        title="Modifier"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(inv)}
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <h3 className="font-extrabold text-white text-sm sm:text-base">
                {editingItem ? 'Modifier' : 'Ajouter'} —{' '}
                {subTab === 'records'
                  ? meta.recordLabel
                  : subTab === 'clients'
                  ? 'Client'
                  : subTab === 'photos'
                  ? 'Photo / Média'
                  : subTab === 'quotes'
                  ? 'Devis / Pro Forma (Hors CA)'
                  : 'Facture SYSCOHADA'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {subTab === 'records' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Titre / Intitulé *</label>
                      <input value={recTitle} onChange={(e) => setRecTitle(e.target.value)} required className={inputCls} placeholder="Ex. Étude structurelle R+5 Almadies" />
                    </div>
                    <div>
                      <label className={labelCls}>Référence (auto si vide)</label>
                      <input value={recCode} onChange={(e) => setRecCode(e.target.value)} className={inputCls} placeholder="Auto" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Catégorie</label>
                      <select value={recCategory} onChange={(e) => setRecCategory(e.target.value)} className={inputCls}>
                        {meta.categories.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Statut</label>
                      <select value={recStatus} onChange={(e) => setRecStatus(e.target.value)} className={inputCls}>
                        {['À traiter', 'En cours', 'Validé', 'Transmis', 'Clôturé'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={labelCls}>Client / Bénéficiaire</label>
                      <input value={recClient} onChange={(e) => setRecClient(e.target.value)} className={inputCls} placeholder="Nom client ou société" list={`clients-list-${entityId}`} />
                    </div>
                    <div>
                      <label className={labelCls}>Localisation</label>
                      <input value={recLocation} onChange={(e) => setRecLocation(e.target.value)} className={inputCls} placeholder="Dakar, Diamniadio..." />
                    </div>
                    <div>
                      <label className={labelCls}>Montant estimé (FCFA)</label>
                      <input type="number" min={0} value={recAmount} onChange={(e) => setRecAmount(e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Photo jointe (optionnel)</label>
                    <div className="flex items-center gap-2">
                      <input value={recPhotoUrl} onChange={(e) => setRecPhotoUrl(e.target.value)} className={inputCls} placeholder="URL image ou cliquez sur Importer" />
                      <label className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-emerald-300 cursor-pointer shrink-0 border border-slate-700">
                        {uploading ? '...' : 'Importer'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(ev) => {
                            const f = ev.target.files?.[0];
                            if (f) handleUploadPhotoFile(f, setRecPhotoUrl);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Notes / Observations techniques</label>
                    <textarea rows={3} value={recNotes} onChange={(e) => setRecNotes(e.target.value)} className={inputCls} />
                  </div>
                </>
              )}

              {subTab === 'clients' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Nom complet / Contact *</label>
                      <input value={cliName} onChange={(e) => setCliName(e.target.value)} required className={inputCls} placeholder="Ex. M. Moussa Diop" />
                    </div>
                    <div>
                      <label className={labelCls}>Société / Organisation</label>
                      <input value={cliCompany} onChange={(e) => setCliCompany(e.target.value)} className={inputCls} placeholder="Ex. Immobilière Dakar SA" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Téléphone</label>
                      <input value={cliPhone} onChange={(e) => setCliPhone(e.target.value)} className={inputCls} placeholder="+221 77 ..." />
                    </div>
                    <div>
                      <label className={labelCls}>Email</label>
                      <input type="email" value={cliEmail} onChange={(e) => setCliEmail(e.target.value)} className={inputCls} placeholder="client@domaine.sn" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={labelCls}>Ville / Adresse</label>
                      <input value={cliCity} onChange={(e) => setCliCity(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>NINEA / RC</label>
                      <input value={cliNinea} onChange={(e) => setCliNinea(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Catégorie</label>
                      <select value={cliCategory} onChange={(e) => setCliCategory(e.target.value)} className={inputCls}>
                        {['Entreprise BTP', 'Particulier', 'Institution / État', 'Promoteur Immobilier', 'Partenaire'].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Notes</label>
                    <textarea rows={2} value={cliNotes} onChange={(e) => setCliNotes(e.target.value)} className={inputCls} />
                  </div>
                </>
              )}

              {subTab === 'photos' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Titre de la photo *</label>
                      <input value={phoTitle} onChange={(e) => setPhoTitle(e.target.value)} required className={inputCls} placeholder="Ex. Coulage dalle R+4 Almadies" />
                    </div>
                    <div>
                      <label className={labelCls}>Catégorie</label>
                      <select value={phoCategory} onChange={(e) => setPhoCategory(e.target.value)} className={inputCls}>
                        {PHOTO_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Fichier image *</label>
                    <div className="flex items-center gap-2">
                      <input value={phoUrl} onChange={(e) => setPhoUrl(e.target.value)} className={inputCls} placeholder="Téléversez une image ou collez un lien" />
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        {uploading ? 'Envoi...' : 'Choisir photo'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(ev) => {
                            const f = ev.target.files?.[0];
                            if (f) handleUploadPhotoFile(f, setPhoUrl);
                          }}
                        />
                      </label>
                    </div>
                    {phoUrl && (
                      <img src={phoUrl} alt="Aperçu" className="mt-2 h-36 rounded-xl object-cover border border-slate-700" />
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea rows={2} value={phoDescription} onChange={(e) => setPhoDescription(e.target.value)} className={inputCls} />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={phoPublished} onChange={(e) => setPhoPublished(e.target.checked)} />
                    Visible dans la galerie de l’entité
                  </label>
                </>
              )}

              {(subTab === 'quotes' || subTab === 'invoices') && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={labelCls}>Type de document</label>
                      <select
                        value={subTab === 'quotes' ? 'Devis' : invDocType}
                        disabled={subTab === 'quotes'}
                        onChange={(e) => setInvDocType(e.target.value as 'Facture' | 'Devis')}
                        className={inputCls}
                      >
                        <option value="Facture">Facture</option>
                        <option value="Devis">Devis / Pro Forma</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Numéro (auto si vide)</label>
                      <input value={invCode} onChange={(e) => setInvCode(e.target.value)} className={inputCls} placeholder="Auto" />
                    </div>
                    <div>
                      <label className={labelCls}>Statut</label>
                      <select value={invStatus} onChange={(e) => setInvStatus(e.target.value)} className={inputCls}>
                        {(subTab === 'quotes'
                          ? ['En attente', 'Envoyé', 'Accepté', "Sans suite (Client n'a pas acheté)", 'Converti en Facture']
                          : ['Brouillon', 'Émise / À régler', 'Partielle', 'Payée', 'Annulée']
                        ).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Client *</label>
                      <input
                        value={invClientName}
                        onChange={(e) => setInvClientName(e.target.value)}
                        required
                        list={`clients-list-${entityId}`}
                        className={inputCls}
                        placeholder="Sélectionnez ou saisissez un client"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Téléphone client</label>
                      <input value={invClientPhone} onChange={(e) => setInvClientPhone(e.target.value)} className={inputCls} placeholder="+221 77 ..." />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Objet de la facture / devis</label>
                      <input value={invTitle} onChange={(e) => setInvTitle(e.target.value)} className={inputCls} placeholder="Ex. Étude géotechnique & essais béton" />
                    </div>
                    <div>
                      <label className={labelCls}>Mode de règlement</label>
                      <select value={invPaymentMethod} onChange={(e) => setInvPaymentMethod(e.target.value)} className={inputCls}>
                        {['Virement bancaire', 'Wave Business', 'Orange Money', 'Chèque', 'Espèces'].map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Invoice lines */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className={labelCls}>Lignes de prestation *</label>
                      <button
                        type="button"
                        onClick={() =>
                          setInvLines((prev) => [...prev, { description: '', qty: 1, unit: 'Unité', unitPrice: 0 }])
                        }
                        className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                      >
                        + Ajouter une ligne
                      </button>
                    </div>
                    {invLines.map((line, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          value={line.description}
                          onChange={(e) =>
                            setInvLines((prev) =>
                              prev.map((l, i) => (i === idx ? { ...l, description: e.target.value } : l))
                            )
                          }
                          placeholder="Désignation"
                          className={`${inputCls} col-span-5`}
                        />
                        <input
                          type="number"
                          min={1}
                          value={line.qty}
                          onChange={(e) =>
                            setInvLines((prev) =>
                              prev.map((l, i) => (i === idx ? { ...l, qty: Number(e.target.value) || 0 } : l))
                            )
                          }
                          placeholder="Qté"
                          className={`${inputCls} col-span-2`}
                        />
                        <input
                          value={line.unit}
                          onChange={(e) =>
                            setInvLines((prev) =>
                              prev.map((l, i) => (i === idx ? { ...l, unit: e.target.value } : l))
                            )
                          }
                          placeholder="Unité"
                          className={`${inputCls} col-span-2`}
                        />
                        <input
                          type="number"
                          min={0}
                          value={line.unitPrice}
                          onChange={(e) =>
                            setInvLines((prev) =>
                              prev.map((l, i) => (i === idx ? { ...l, unitPrice: Number(e.target.value) || 0 } : l))
                            )
                          }
                          placeholder="P.U."
                          className={`${inputCls} col-span-2`}
                        />
                        <button
                          type="button"
                          onClick={() => setInvLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev))}
                          className="col-span-1 p-2 text-rose-400 hover:text-rose-300"
                          title="Retirer la ligne"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-xl p-3">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input type="checkbox" checked={invApplyTva} onChange={(e) => setInvApplyTva(e.target.checked)} />
                      Appliquer TVA 18 % (SYSCOHADA)
                    </label>
                    <div className="text-right text-xs space-y-0.5">
                      <div className="text-slate-400">HT : {formatFCFA(subtotalDraft)}</div>
                      {invApplyTva && <div className="text-slate-400">TVA 18 % : {formatFCFA(tvaDraft)}</div>}
                      <div className="text-sm font-black text-emerald-400">Total TTC : {formatFCFA(ttcDraft)}</div>
                    </div>
                  </div>
                </>
              )}

              <datalist id={`clients-list-${entityId}`}>
                {clients.map((c) => (
                  <option key={c.id} value={c.title} />
                ))}
              </datalist>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white ${meta.accent} disabled:opacity-50`}
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Enregistrement...' : editingItem ? 'Enregistrer les modifications' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4">
            <h3 className="font-extrabold text-white text-sm">Confirmer la suppression</h3>
            <p className="text-xs text-slate-300">
              Voulez-vous vraiment supprimer définitivement <strong>« {deleteTarget.title} »</strong> ({deleteTarget.code}) ?
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Annuler
              </button>
              <button
                onClick={confirmDelete}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
              >
                {saving ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
