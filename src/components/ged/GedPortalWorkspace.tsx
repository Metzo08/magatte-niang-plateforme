'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  HardDrive,
  FolderOpen,
  FileText,
  Upload,
  Search,
  Share2,
  Bell,
  ShieldCheck,
  Users,
  History,
  LogOut,
  Plus,
  Download,
  Trash2,
  RefreshCw,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ArrowLeft,
  Smartphone,
  Mail,
  Copy,
  Send,
  Film,
  Package,
  Image as ImageIcon,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DEFAULT_GED_API_URL,
  formatBytesFr,
  gedFetch,
  getGedApiUrl,
  getStoredSession,
  saveStoredSession,
  setGedApiUrl,
  type GedAuditLog,
  type GedDocument,
  type GedDocumentVersion,
  type GedEntitySummary,
  type GedFolder,
  type GedNotification,
  type GedRole,
  type GedUser,
} from '@/lib/gedApiClient';
import { ENTITY_STORAGE_QUOTAS } from '@/lib/storageQuotas';

type GedTab = 'dashboard' | 'documents' | 'users' | 'notifications' | 'audit';

const DEMO_ENTITIES: GedEntitySummary[] = Object.values(ENTITY_STORAGE_QUOTAS).map((q) => ({
  id: q.entityId,
  name: q.label,
  storageSubpath: q.folderKey,
  description: q.purpose,
  quotaBytes: q.quotaGB * 1024 * 1024 * 1024,
  usedBytes: 0,
  usagePercent: 0,
  documentsCount: 0,
}));

const ENTITY_VISUALS: Record<
  string,
  {
    image: string;
    bannerBg: string;
    badge: string;
    tagline: string;
    accent: string;
    dot: string;
    bar: string;
    btn: string;
    pillActive: string;
    border: string;
    categories: string[];
  }
> = {
  'serma-btp': {
    image: '/images/serma-btp.jpg',
    bannerBg: '/images/hero-chantier.jpg',
    badge: 'BTP & Charpente',
    tagline: 'Bureau d’études, charpente métallique, maquettes BIM/3D, plans DWG/IFC et archives chantiers.',
    accent: 'from-rose-600 to-sky-500',
    dot: 'bg-rose-500',
    bar: 'bg-rose-500',
    btn: 'bg-rose-600 hover:bg-rose-500',
    pillActive: 'bg-rose-600 text-white',
    border: 'border-rose-500/35 hover:border-rose-400/70',
    categories: ['Plans DWG / BIM', 'Notes de calcul Eurocodes', 'DAO / Devis', 'Photos chantier', 'PV réception', 'Contrats & Administratif'],
  },
  pgt: {
    image: '/images/pgt.jpg',
    bannerBg: '/images/port-conteneurs.jpg',
    badge: 'Direction & Transit',
    tagline: 'Sourcing international (Dubaï / Dakar), dossiers transit, gouvernance et archives Direction Générale.',
    accent: 'from-blue-500 to-cyan-400',
    dot: 'bg-blue-400',
    bar: 'bg-blue-400',
    btn: 'bg-blue-600 hover:bg-blue-500',
    pillActive: 'bg-blue-600 text-white',
    border: 'border-blue-500/35 hover:border-blue-400/70',
    categories: ['Dossiers transit & import', 'Gouvernance Direction', 'Contrats stratégiques', 'Factures internationales', 'Archives DG'],
  },
  'sbs-group': {
    image: '/images/sbs-group.jpg',
    bannerBg: '/images/architecture-moderne.jpg',
    badge: 'Holding & Marchés',
    tagline: 'Archivage DAO, offres techniques & financières (PDF, Word, Excel), marchés BTP et conventions groupe.',
    accent: 'from-emerald-500 to-teal-400',
    dot: 'bg-emerald-400',
    bar: 'bg-emerald-400',
    btn: 'bg-emerald-600 hover:bg-emerald-500',
    pillActive: 'bg-emerald-600 text-white',
    border: 'border-emerald-500/35 hover:border-emerald-400/70',
    categories: ['DAO / Appels d’offres', 'Offres techniques', 'Offres financières', 'Devis & Factures', 'Marchés BTP', 'RH / Administratif'],
  },
  'sbs-labo': {
    image: '/images/sbs-labo.png',
    bannerBg: '/images/illustrations/bg-laboratoire-geotechnique.jpg',
    badge: 'Géotechnique C2/A3',
    tagline: 'PV géotechniques agréés C2/A3, essais d’écrasement béton, rapports de carottages et certificats qualité.',
    accent: 'from-teal-500 to-cyan-400',
    dot: 'bg-teal-400',
    bar: 'bg-teal-400',
    btn: 'bg-teal-600 hover:bg-teal-500',
    pillActive: 'bg-teal-600 text-white',
    border: 'border-teal-500/35 hover:border-teal-400/70',
    categories: ['PV Géotechniques C2/A3', 'Essais béton (Écrasement)', 'Rapports carottages', 'Certificats labo', 'Devis / Factures'],
  },
  p2m: {
    image: '/images/p2m.jpg',
    bannerBg: '/images/p2m-blocks/bloc-carrelage.jpg',
    badge: 'Showroom Matériaux',
    tagline: 'Showroom carrelage & sanitaires, devis & factures clients, bons de sortie et suivi journalier.',
    accent: 'from-amber-500 to-yellow-400',
    dot: 'bg-amber-400',
    bar: 'bg-amber-400',
    btn: 'bg-amber-600 hover:bg-amber-500',
    pillActive: 'bg-amber-600 text-white',
    border: 'border-amber-500/35 hover:border-amber-400/70',
    categories: ['Factures clients', 'Devis showroom', 'Bons de sortie', 'Catalogues matériaux', 'Suivi journalier'],
  },
  'sbs-industries': {
    image: '/images/sbs-industries.png',
    bannerBg: '/images/beton-prefabrique.jpg',
    badge: 'Préfabrication Béton',
    tagline: 'Production usine (briques, hourdis, pavés, BPE), factures, bons de sortie et suivi des stocks.',
    accent: 'from-orange-500 to-amber-400',
    dot: 'bg-orange-400',
    bar: 'bg-orange-400',
    btn: 'bg-orange-600 hover:bg-orange-500',
    pillActive: 'bg-orange-600 text-white',
    border: 'border-orange-500/35 hover:border-orange-400/70',
    categories: ['Factures usine', 'Bons de sortie', 'Fiches production (Briques/Hourdis/Pavés)', 'Stocks & BPE', 'Devis'],
  },
  'sbs-logistik': {
    image: '/images/sbs-logistik.png',
    bannerBg: '/images/entrepot-logistique.jpg',
    badge: 'Flotte & Engins',
    tagline: 'Parc d’engins de terrassement & levage, contrats de location, fiches maintenance SAV et assurances.',
    accent: 'from-violet-500 to-indigo-400',
    dot: 'bg-violet-400',
    bar: 'bg-violet-400',
    btn: 'bg-violet-600 hover:bg-violet-500',
    pillActive: 'bg-violet-600 text-white',
    border: 'border-violet-500/35 hover:border-violet-400/70',
    categories: ['Contrats location engins', 'Fiches maintenance & SAV', 'Bons de sortie flotte', 'Factures & Devis', 'Cartes grises / Assurances'],
  },
};

const DEFAULT_ENTITY_VISUAL = {
  image: '/images/hero-chantier.jpg',
  bannerBg: '/images/hero-chantier.jpg',
  badge: 'Entité GED',
  tagline: 'Dépôt sécurisé, classement par dossier, versions et partage.',
  accent: 'from-emerald-500 to-sky-500',
  dot: 'bg-emerald-400',
  bar: 'bg-emerald-500',
  btn: 'bg-emerald-600 hover:bg-emerald-500',
  pillActive: 'bg-emerald-600 text-white',
  border: 'border-slate-700 hover:border-emerald-400/60',
  categories: ['DAO / Devis', 'Offre technique & financière', 'Facture / Bon de sortie', 'RH / Administratif'],
};

const ALL_GROUP_ENTITIES = Object.values(ENTITY_STORAGE_QUOTAS).map((q) => ({
  id: q.entityId,
  name: q.label,
}));

type DocFileKind = 'ALL' | 'DOC' | 'VIDEO' | 'IMAGE' | 'SOFTWARE' | 'BIM';
type DocSortMode = 'recent' | 'name_asc' | 'name_desc' | 'size_desc' | 'size_asc';

function classifyDocKind(doc: GedDocument): Exclude<DocFileKind, 'ALL'> {
  const name = (doc.original_name || '').toLowerCase();
  const mime = (doc.mime_type || '').toLowerCase();
  if (/\.(mp4|mov|avi|mkv|webm|m4v|3gp|mp3|wav|m4a|ogg)$/.test(name) || mime.startsWith('video/') || mime.startsWith('audio/')) {
    return 'VIDEO';
  }
  if (/\.(png|jpg|jpeg|webp|gif|bmp|tif|tiff)$/.test(name) || mime.startsWith('image/')) {
    return 'IMAGE';
  }
  if (/\.(exe|msi|apk|dmg|deb|iso|zip|rar|7z|tar|gz)$/.test(name)) {
    return 'SOFTWARE';
  }
  if (/\.(dwg|dxf|ifc|rvt|skp|stl|obj|glb|gltf)$/.test(name)) {
    return 'BIM';
  }
  return 'DOC';
}

const FILE_KIND_META: Record<Exclude<DocFileKind, 'ALL'>, { label: string; badgeCls: string }> = {
  DOC: { label: 'Document', badgeCls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  VIDEO: { label: 'Vidéo / Audio', badgeCls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  IMAGE: { label: 'Image', badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  SOFTWARE: { label: 'Logiciel / Archive', badgeCls: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  BIM: { label: 'Plan BIM / CAO', badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
};

export function GedPortalWorkspace() {
  const [apiUrl, setApiUrlState] = useState(DEFAULT_GED_API_URL);
  const [sessionUser, setSessionUser] = useState<GedUser | null>(null);
  const [demoMode, setDemoMode] = useState(false);

  // Login form
  const [email, setEmail] = useState('dg@magatteniang-expert.sn');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Active tab & filters
  const [tab, setTab] = useState<GedTab>('dashboard');
  const [selectedEntity, setSelectedEntity] = useState<string>('serma-btp');
  const [selectedFolder, setSelectedFolder] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

  // Data
  const [entities, setEntities] = useState<GedEntitySummary[]>(DEMO_ENTITIES);
  const [storageProvider, setStorageProvider] = useState('Stockage Cloud Sécurisé');
  const [folders, setFolders] = useState<GedFolder[]>([]);
  const [documents, setDocuments] = useState<GedDocument[]>([]);
  const [users, setUsers] = useState<Array<{ id: string; email: string; full_name: string; role: GedRole; entity_id: string; is_active: boolean }>>([]);
  const [notifications, setNotifications] = useState<GedNotification[]>([]);
  const [auditLogs, setAuditLogs] = useState<GedAuditLog[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals / forms
  const [newFolderName, setNewFolderName] = useState('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('DAO / Devis');
  const [uploading, setUploading] = useState(false);
  const [folderProgress, setFolderProgress] = useState('');
  const [versionsDoc, setVersionsDoc] = useState<GedDocument | null>(null);
  const [versionsList, setVersionsList] = useState<GedDocumentVersion[]>([]);
  const [shareDoc, setShareDoc] = useState<GedDocument | null>(null);
  const [shareTargetEntity, setShareTargetEntity] = useState('sbs-group');
  const [shareLinkResult, setShareLinkResult] = useState('');
  const [shareMode, setShareMode] = useState<'internal' | 'external'>('internal');
  const [sharePermission, setSharePermission] = useState<'READ' | 'DOWNLOAD' | 'EDIT'>('DOWNLOAD');
  const [shareExpiresHours, setShareExpiresHours] = useState<number>(72);
  const [shareRecipientEmail, setShareRecipientEmail] = useState('');
  const [shareRecipientPhone, setShareRecipientPhone] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState<DocFileKind>('ALL');
  const [docCategoryFilter, setDocCategoryFilter] = useState<string>('ALL');
  const [docSort, setDocSort] = useState<DocSortMode>('recent');
  const [showMobileModal, setShowMobileModal] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [newUserForm, setNewUserForm] = useState({
    email: '',
    fullName: '',
    password: '',
    role: 'COLLABORATOR' as GedRole,
    entityId: 'serma-btp',
  });

  const notify = (msg: string, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    setApiUrlState(getGedApiUrl());
    const stored = getStoredSession();
    if (stored?.user) {
      setSessionUser(stored.user);
      if (stored.user.entityId) setSelectedEntity(stored.user.entityId);
    }
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallMobileApp = async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      setDeferredInstallPrompt(null);
      return;
    }
    setShowMobileModal(true);
  };

  const loadAll = useCallback(async () => {
    if (!sessionUser || demoMode) return;
    setLoading(true);
    try {
      const [entRes, foldRes, docRes, notifRes, auditRes] = await Promise.all([
        gedFetch('/api/entities'),
        gedFetch(`/api/folders?entityId=${encodeURIComponent(selectedEntity)}`),
        gedFetch(
          `/api/documents?entityId=${encodeURIComponent(selectedEntity)}${
            selectedFolder ? `&folderId=${encodeURIComponent(selectedFolder)}` : ''
          }${searchQuery.trim() ? `&q=${encodeURIComponent(searchQuery.trim())}` : ''}`
        ),
        gedFetch('/api/notifications'),
        gedFetch(`/api/audit?entityId=${encodeURIComponent(selectedEntity)}`),
      ]);
      if (entRes.ok) {
        const ej = await entRes.json();
        if (Array.isArray(ej.entities)) setEntities(ej.entities);
        if (ej.storageProvider && !/hetzner|bx21/i.test(String(ej.storageProvider))) {
          setStorageProvider(ej.storageProvider);
        }
      }
      if (foldRes.ok) {
        const fj = await foldRes.json();
        setFolders(Array.isArray(fj.folders) ? fj.folders : []);
      }
      if (docRes.ok) {
        const dj = await docRes.json();
        setDocuments(Array.isArray(dj.documents) ? dj.documents : []);
      }
      if (notifRes.ok) {
        const nj = await notifRes.json();
        setNotifications(Array.isArray(nj.notifications) ? nj.notifications : []);
      }
      if (auditRes.ok) {
        const aj = await auditRes.json();
        setAuditLogs(Array.isArray(aj.logs) ? aj.logs : []);
      }
      if (sessionUser.role === 'DG' || sessionUser.role === 'ENTITY_ADMIN') {
        const uRes = await gedFetch('/api/users');
        if (uRes.ok) {
          const uj = await uRes.json();
          if (Array.isArray(uj)) setUsers(uj);
        }
      }
    } catch {
      notify('Serveur GED inaccessible (vérifier URL VPS ou activer le mode aperçu).', true);
    } finally {
      setLoading(false);
    }
  }, [sessionUser, demoMode, selectedEntity, selectedFolder, searchQuery]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    setGedApiUrl(apiUrl);
    try {
      const res = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Identifiants invalides.');
      saveStoredSession(data);
      setSessionUser(data.user);
      setDemoMode(false);
      if (data.user.entityId) setSelectedEntity(data.user.entityId);
    } catch (err: any) {
      setAuthError(err?.message || 'Impossible de joindre le serveur GED NestJS.');
    } finally {
      setAuthLoading(false);
    }
  };

  const enterPreviewMode = () => {
    setDemoMode(true);
    setSessionUser({
      id: 'demo-dg',
      email: 'dg@magatteniang-expert.sn',
      fullName: 'Magatte NIANG (Aperçu GED)',
      role: 'DG',
      entityId: null,
    });
    setEntities(DEMO_ENTITIES);
    setDocuments([
      {
        id: 'demo-1',
        entity_id: 'serma-btp',
        folder_id: null,
        title: 'Note de calcul Eurocodes · Hangar Rufisque',
        description: 'Modélisation 3D/BIM & charpente métallique',
        category: 'Études BIM',
        current_version: 2,
        mime_type: 'application/pdf',
        original_name: 'Note_Calcul_Hangar_Rufisque_v2.pdf',
        size_bytes: 4_850_000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        uploaded_by_name: 'Direction SERMA BTP',
      },
      {
        id: 'demo-2',
        entity_id: 'sbs-group',
        folder_id: null,
        title: 'DAO Marché Sandaga R+7 · Offre Technique & Financière',
        description: 'Dossier complet PDF + Word + BPU Excel',
        category: 'DAO / Devis',
        current_version: 1,
        mime_type: 'application/pdf',
        original_name: 'OFFRE_TECHNIQUE_FINANCIERE_01_2026.pdf',
        size_bytes: 2_310_000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        uploaded_by_name: 'Bureau Méthodes SB-S GROUP',
      },
    ]);
  };

  const handleLogout = async () => {
    const stored = getStoredSession();
    if (!demoMode && stored?.refreshToken) {
      await gedFetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: stored.refreshToken }),
      }).catch(() => {});
    }
    saveStoredSession(null);
    setSessionUser(null);
    setDemoMode(false);
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    if (demoMode) {
      setFolders((prev) => [
        ...prev,
        { id: `f-${Date.now()}`, entity_id: selectedEntity, parent_id: null, name: newFolderName.trim(), created_at: new Date().toISOString() },
      ]);
      setNewFolderName('');
      notify('Dossier créé (mode aperçu).');
      return;
    }
    const res = await gedFetch('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityId: selectedEntity, name: newFolderName.trim() }),
    });
    if (res.ok) {
      setNewFolderName('');
      notify('Dossier créé sur PostgreSQL.');
      loadAll();
    } else {
      notify('Impossible de créer le dossier.', true);
    }
  };

  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFiles = Array.from(e.target.files || []);
    e.target.value = '';
    const files = rawFiles.filter(
      (f) => f.size > 0 && !/^(\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(f.name) && !f.name.startsWith('~$')
    );
    if (files.length === 0) {
      notify('Aucun fichier valide trouvé dans ce dossier.', true);
      return;
    }

    const firstRel = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
    const rootFolderName = (firstRel.split('/')[0] || '').trim() || `Dossier_${new Date().toISOString().slice(0, 10)}`;
    const curVis = ENTITY_VISUALS[selectedEntity] || DEFAULT_ENTITY_VISUAL;
    const categoryToUse = curVis.categories.includes(uploadCategory) ? uploadCategory : curVis.categories[0];

    setUploading(true);
    setFolderProgress(`Création du dossier « ${rootFolderName} »…`);
    try {
      let targetFolderId = folders.find((f) => f.name.toLowerCase() === rootFolderName.toLowerCase())?.id || '';
      if (!targetFolderId) {
        const fRes = await gedFetch('/api/folders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entityId: selectedEntity, name: rootFolderName }),
        });
        if (fRes.ok) {
          const fj = await fRes.json();
          targetFolderId = fj?.folder?.id || fj?.id || '';
        }
      }

      let okCount = 0;
      let failCount = 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setFolderProgress(`Dossier « ${rootFolderName} » : ${i + 1} / ${files.length} fichiers…`);
        const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
        const fd = new FormData();
        fd.append('file', file);
        fd.append('entityId', selectedEntity);
        if (targetFolderId) fd.append('folderId', targetFolderId);
        fd.append('title', file.name);
        fd.append('description', relPath !== file.name ? `Import dossier : ${relPath}` : `Import dossier : ${rootFolderName}`);
        fd.append('category', categoryToUse);

        try {
          const res = await gedFetch('/api/documents', { method: 'POST', body: fd });
          if (res.ok) okCount++;
          else failCount++;
        } catch {
          failCount++;
        }
      }

      if (targetFolderId) setSelectedFolder(targetFolderId);
      await loadAll();
      if (failCount === 0) {
        notify(`Dossier « ${rootFolderName} » déposé : ${okCount} fichier(s) enregistré(s) !`);
      } else {
        notify(`Dossier « ${rootFolderName} » : ${okCount} enregistré(s), ${failCount} ignoré(s) (format ou taille).`, okCount === 0);
      }
    } catch {
      notify('Erreur réseau lors du dépôt du dossier.', true);
    } finally {
      setUploading(false);
      setFolderProgress('');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      if (demoMode) {
        setDocuments((prev) => [
          {
            id: `doc-${Date.now()}`,
            entity_id: selectedEntity,
            folder_id: selectedFolder || null,
            title: uploadTitle.trim() || file.name,
            description: '',
            category: uploadCategory,
            current_version: 1,
            mime_type: file.type || 'application/octet-stream',
            original_name: file.name,
            size_bytes: file.size,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            uploaded_by_name: sessionUser?.fullName,
          },
          ...prev,
        ]);
        setUploadTitle('');
        notify(`« ${file.name} » ajouté (mode aperçu). Connectez le serveur GED pour le stockage réel.`);
        return;
      }

      const fd = new FormData();
      fd.append('file', file);
      fd.append('entityId', selectedEntity);
      if (selectedFolder) fd.append('folderId', selectedFolder);
      if (uploadTitle.trim()) fd.append('title', uploadTitle.trim());
      fd.append('category', uploadCategory);

      const res = await gedFetch('/api/documents', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Échec du dépôt.');
      setUploadTitle('');
      notify(`Document « ${file.name} » stocké et chiffré sur ${storageProvider}.`);
      loadAll();
    } catch (err: any) {
      notify(err?.message || 'Erreur upload', true);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleUploadNewVersion = async (doc: GedDocument, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (demoMode) {
      setDocuments((prev) => prev.map((d) => (d.id === doc.id ? { ...d, current_version: d.current_version + 1, original_name: file.name } : d)));
      notify(`Version v${doc.current_version + 1} enregistrée (aperçu).`);
      e.target.value = '';
      return;
    }
    const fd = new FormData();
    fd.append('file', file);
    fd.append('changeNote', `Nouvelle version déposée par ${sessionUser?.fullName}`);
    const res = await gedFetch(`/api/documents/${doc.id}/versions`, { method: 'POST', body: fd });
    if (res.ok) {
      notify(`Nouvelle version v${doc.current_version + 1} enregistrée.`);
      loadAll();
      openVersionsModal(doc);
    } else {
      notify('Échec ajout de version.', true);
    }
    e.target.value = '';
  };

  const openVersionsModal = async (doc: GedDocument) => {
    setVersionsDoc(doc);
    if (demoMode) {
      setVersionsList([
        { id: 'v1', version_number: doc.current_version, original_name: doc.original_name, mime_type: doc.mime_type, size_bytes: doc.size_bytes, change_note: 'Version courante', created_at: doc.updated_at, uploaded_by_name: doc.uploaded_by_name },
      ]);
      return;
    }
    const res = await gedFetch(`/api/documents/${doc.id}/versions`);
    if (res.ok) {
      const data = await res.json();
      setVersionsList(Array.isArray(data.versions) ? data.versions : []);
    }
  };

  const handleDownload = async (doc: GedDocument) => {
    if (demoMode) {
      notify('Téléchargement réel actif dès connexion au serveur GED.');
      return;
    }
    const res = await gedFetch(`/api/documents/${doc.id}/download`);
    if (!res.ok) {
      notify('Impossible de télécharger ce document.', true);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.original_name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleCreateDefaultFolders = async () => {
    const curVis = ENTITY_VISUALS[selectedEntity] || DEFAULT_ENTITY_VISUAL;
    const defaults = curVis.categories.slice(0, 4);
    let created = 0;
    for (const name of defaults) {
      if (folders.some((f) => f.name.toLowerCase() === name.toLowerCase())) continue;
      const res = await gedFetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityId: selectedEntity, name }),
      });
      if (res.ok) created++;
    }
    if (created > 0) {
      notify(`${created} dossiers métiers créés et prêts à classer vos fichiers.`);
      loadAll();
    }
  };

  const handleCreateShare = async (createPublicLink: boolean) => {
    if (!shareDoc) return;
    if (demoMode) {
      setShareLinkResult(createPublicLink ? `${apiUrl}/api/shares/public/demo-token-24h` : `Partagé avec ${shareTargetEntity} (aperçu).`);
      return;
    }
    const res = await gedFetch('/api/shares', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documentId: shareDoc.id,
        targetEntityId: createPublicLink ? undefined : shareTargetEntity,
        permission: sharePermission,
        expiresInHours: shareExpiresHours > 0 ? shareExpiresHours : undefined,
        createPublicLink,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.share?.public_token) {
        setShareLinkResult(`${getGedApiUrl()}/api/shares/public/${data.share.public_token}`);
      } else {
        const entLabel = ALL_GROUP_ENTITIES.find((e) => e.id === shareTargetEntity)?.name || shareTargetEntity;
        setShareLinkResult(`Partagé directement dans l’espace de ${entLabel}.`);
      }
      notify('Partage sécurisé créé.');
    } else {
      notify('Impossible de créer le partage.', true);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (demoMode) {
      setUsers((prev) => [{ id: `u-${Date.now()}`, email: newUserForm.email, full_name: newUserForm.fullName, role: newUserForm.role, entity_id: newUserForm.entityId, is_active: true }, ...prev]);
      setNewUserForm({ email: '', fullName: '', password: '', role: 'COLLABORATOR', entityId: selectedEntity });
      notify('Collaborateur ajouté (aperçu).');
      return;
    }
    const res = await gedFetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUserForm),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNewUserForm({ email: '', fullName: '', password: '', role: 'COLLABORATOR', entityId: selectedEntity });
      notify('Collaborateur créé avec succès.');
      loadAll();
    } else {
      notify(data.message || 'Erreur création collaborateur.', true);
    }
  };

  const totalQuotaBytes = useMemo(() => entities.reduce((s, e) => s + e.quotaBytes, 0), [entities]);
  const totalUsedBytes = useMemo(() => entities.reduce((s, e) => s + e.usedBytes, 0), [entities]);
  const unreadNotifs = notifications.filter((n) => !n.is_read).length;

  // ==================== ÉCRAN DE CONNEXION ====================
  if (!sessionUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-7 space-y-6 shadow-2xl">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <HardDrive className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-white">GED Écosystème Magatte Niang</h1>
            <p className="text-xs text-slate-400">
              Plateforme documentaire mutualisée · 7 espaces cloisonnés · Écosystème Magatte Niang
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">URL API Backend GED (VPS Hostinger)</label>
              <input
                type="url"
                value={apiUrl}
                onChange={(e) => setApiUrlState(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">Email professionnel</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">Mot de passe</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-white"
              />
            </div>

            {authError && (
              <div className="rounded-xl bg-rose-950/70 border border-rose-700 px-3 py-2 text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition disabled:opacity-60"
            >
              {authLoading ? 'Connexion sécurisée…' : 'Se connecter à la GED'}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-800 space-y-2.5 text-center">
            <a
              href="https://ged-api.magatteniang-expert.sn/downloads/ged-magatte-niang-release.apk"
              download="ged-magatte-niang-release.apk"
              className="w-full py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition inline-flex items-center justify-center gap-2"
            >
              <Smartphone className="w-4 h-4" /> Télécharger l’application Android (.apk)
            </a>
            <Link href="/" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5" /> Retour au portail Magatte Niang
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==================== ESPACE GED CONNECTÉ ====================
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/95 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-white flex items-center gap-2">
              GED Écosystème Magatte Niang
              {demoMode && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                  Mode aperçu
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              {sessionUser.fullName} · Rôle : <strong className="text-emerald-400">{sessionUser.role}</strong> · {storageProvider}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleInstallMobileApp}
            className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5"
          >
            <Smartphone className="w-3.5 h-3.5" /> App Mobile
          </button>
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Actualiser
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-xs font-bold text-rose-300 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Déconnexion
          </button>
        </div>
      </header>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-xs font-bold shadow-2xl border ${
            toast.err ? 'bg-rose-950 border-rose-500 text-rose-200' : 'bg-emerald-950 border-emerald-500 text-emerald-200'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {showMobileModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" /> Installer l’Application Mobile GED
              </h3>
              <button
                type="button"
                onClick={() => setShowMobileModal(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Fermer
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Installez la GED directement sur l’écran d’accueil de votre téléphone pour accéder aux 7 entités, consulter et téléverser vos fichiers/photos en plein écran :
            </p>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-2.5">
                <div className="font-bold text-emerald-400">Application Android native (.apk)</div>
                <p className="text-slate-300">
                  Téléchargez et installez directement l’application <strong>GED Magatte Niang</strong> sur votre téléphone Android (pré-connectée à <strong>ged-api.magatteniang-expert.sn</strong>) :
                </p>
                <a
                  href="https://ged-api.magatteniang-expert.sn/downloads/ged-magatte-niang-release.apk"
                  download="ged-magatte-niang-release.apk"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" /> Télécharger l’APK Android (28,5 Mo)
                </a>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="font-bold text-sky-400 mb-1">iPhone / iPad (Safari)</div>
                <p className="text-slate-300">
                  Ouvrez <strong>magatteniang-expert.sn/ged</strong> dans Safari → bouton <strong>Partager</strong> (carré avec flèche) → <strong>Sur l’écran d’accueil</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowMobileModal(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              Compris
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Barre latérale */}
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/60 p-3 space-y-4">
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto">
            {[
              { id: 'dashboard' as GedTab, label: 'Tableau de bord', icon: HardDrive },
              { id: 'documents' as GedTab, label: 'Documents & Dossiers', icon: FolderOpen },
              { id: 'users' as GedTab, label: 'Collaborateurs & Droits', icon: Users },
              { id: 'notifications' as GedTab, label: `Alertes (${unreadNotifs})`, icon: Bell },
              { id: 'audit' as GedTab, label: 'Historique & Audit', icon: ShieldCheck },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                    tab === item.id ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:block pt-3 border-t border-slate-800 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2">
              Espaces des 7 entités
            </div>
            {entities.map((ent) => {
              const vis = ENTITY_VISUALS[ent.id] || DEFAULT_ENTITY_VISUAL;
              return (
                <button
                  key={ent.id}
                  type="button"
                  onClick={() => {
                    setSelectedEntity(ent.id);
                    setSelectedFolder('');
                    setTab('documents');
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition flex items-center justify-between gap-2 ${
                    selectedEntity === ent.id ? 'bg-slate-800 text-emerald-300 font-bold' : 'text-slate-400 hover:bg-slate-800/50'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${vis.dot}`} />
                    <span className="truncate">{ent.name}</span>
                  </span>
                  <span className="text-[10px] font-mono opacity-80 shrink-0 ml-1">
                    {formatBytesFr(ent.quotaBytes)}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Contenu principal */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {tab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="text-[11px] font-mono text-slate-400">STOCKAGE MUTUALISÉ</div>
                  <div className="text-2xl font-extrabold text-emerald-400 mt-1">{formatBytesFr(totalQuotaBytes)} alloués</div>
                  <div className="text-xs text-slate-400 mt-1">Utilisé : {formatBytesFr(totalUsedBytes)} / {formatBytesFr(totalQuotaBytes)}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="text-[11px] font-mono text-slate-400">ESPACES CLOISONNÉS</div>
                  <div className="text-2xl font-extrabold text-white mt-1">{entities.length} entités</div>
                  <div className="text-xs text-slate-400 mt-1">Quotas dédiés par entité · Direction Générale</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="text-[11px] font-mono text-slate-400">SÉCURITÉ & AUDIT</div>
                  <div className="text-2xl font-extrabold text-sky-400 mt-1">JWT + SFTP Isolé</div>
                  <div className="text-xs text-slate-400 mt-1">Magic bytes · Versions · Sauvegardes chiffrées</div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                {entities.map((ent) => {
                  const vis = ENTITY_VISUALS[ent.id] || DEFAULT_ENTITY_VISUAL;
                  return (
                    <div
                      key={ent.id}
                      className={`group relative overflow-hidden rounded-2xl border bg-slate-900 transition-all duration-300 shadow-lg ${vis.border}`}
                    >
                      {/* Photo métier en arrière-plan */}
                      <div
                        className="absolute inset-0 bg-cover bg-center opacity-35 group-hover:opacity-45 group-hover:scale-105 transition-all duration-500"
                        style={{ backgroundImage: `url(${vis.image})` }}
                      />
                      {/* Voile dégradé sombre pour une lisibilité parfaite */}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-slate-950/55" />
                      {/* Liseré couleur identitaire en haut */}
                      <div className={`relative z-10 h-1 w-full bg-gradient-to-r ${vis.accent}`} />

                      <div className="relative z-10 p-5 space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-950/75 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-slate-200 mb-1.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${vis.dot}`} />
                              {vis.badge}
                            </span>
                            <h3 className="font-extrabold text-white text-base tracking-tight drop-shadow-sm">
                              {ent.name}
                            </h3>
                            <p className="text-[11.5px] text-slate-300 mt-0.5 line-clamp-2">
                              {ent.description}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-slate-950/80 border border-emerald-400/40 text-emerald-300 text-[11px] font-mono font-bold shrink-0">
                            {formatBytesFr(ent.quotaBytes)}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-300 font-mono">
                            <span>{formatBytesFr(ent.usedBytes)} utilisés</span>
                            <span>{ent.usagePercent}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-950/80 border border-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${vis.bar}`}
                              style={{ width: `${Math.min(100, ent.usagePercent)}%` }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEntity(ent.id);
                            setTab('documents');
                          }}
                          className="w-full py-2.5 rounded-xl bg-slate-950/80 hover:bg-emerald-600 border border-white/15 hover:border-emerald-400 text-xs font-bold text-white backdrop-blur-xs transition"
                        >
                          Ouvrir l’espace ({ent.documentsCount} doc.)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'documents' && (() => {
            const curEnt = entities.find((e) => e.id === selectedEntity);
            const curVis = ENTITY_VISUALS[selectedEntity] || DEFAULT_ENTITY_VISUAL;
            const activeCategory = curVis.categories.includes(uploadCategory)
              ? uploadCategory
              : curVis.categories[0];
            const visibleDocuments = documents
              .filter((d) => {
                if (docTypeFilter !== 'ALL' && classifyDocKind(d) !== docTypeFilter) return false;
                if (docCategoryFilter !== 'ALL' && d.category !== docCategoryFilter) return false;
                return true;
              })
              .sort((a, b) => {
                if (docSort === 'name_asc') return a.title.localeCompare(b.title, 'fr');
                if (docSort === 'name_desc') return b.title.localeCompare(a.title, 'fr');
                if (docSort === 'size_desc') return Number(b.size_bytes) - Number(a.size_bytes);
                if (docSort === 'size_asc') return Number(a.size_bytes) - Number(b.size_bytes);
                return new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime();
              });
            return (
            <div className="space-y-5">
              {/* Bannière héroïque identitaire propre à chaque entité */}
              <div className={`relative overflow-hidden rounded-2xl border bg-slate-900 shadow-xl ${curVis.border}`}>
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-30"
                  style={{ backgroundImage: `url(${curVis.bannerBg})` }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/85 to-slate-950/65" />
                <div className={`relative z-10 h-1.5 w-full bg-gradient-to-r ${curVis.accent}`} />

                <div className="relative z-10 p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 h-16 rounded-2xl overflow-hidden border border-white/15 bg-slate-950/80 shrink-0 shadow-lg">
                        <img
                          src={curVis.image}
                          alt={curEnt?.name || selectedEntity}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-slate-200">
                            <span className={`w-1.5 h-1.5 rounded-full ${curVis.dot}`} />
                            {curVis.badge}
                          </span>
                          {curEnt && (
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-white/15 text-[11px] font-mono font-bold text-emerald-300">
                              {formatBytesFr(curEnt.usedBytes)} / {formatBytesFr(curEnt.quotaBytes)} ({curEnt.usagePercent}%)
                            </span>
                          )}
                        </div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight truncate">
                          {curEnt?.name || selectedEntity}
                        </h2>
                        <p className="text-xs text-slate-300 mt-0.5 max-w-2xl">
                          {curVis.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="relative w-full lg:w-72 shrink-0">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={`Rechercher dans ${curEnt?.name || selectedEntity}...`}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs text-white placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  {/* Barre dépôt adaptée aux catégories métiers de l'entité */}
                  <div className="grid md:grid-cols-4 gap-3 pt-1">
                    <input
                      type="text"
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="Titre du document (optionnel)"
                      className="px-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs text-white placeholder:text-slate-400"
                    />
                    <select
                      value={activeCategory}
                      onChange={(e) => setUploadCategory(e.target.value)}
                      className="px-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs text-white"
                    >
                      {curVis.categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer transition shadow-md ${curVis.btn}`}>
                        <Upload className="w-4 h-4 shrink-0" />
                        <span className="truncate">{uploading && !folderProgress ? 'Téléversement…' : 'Déposer fichier / vidéo / logiciel'}</span>
                        <input type="file" className="hidden" disabled={uploading} onChange={handleFileUpload} />
                      </label>
                      <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-white/25 text-white text-xs font-bold cursor-pointer transition shadow-md">
                        <FolderOpen className="w-4 h-4 shrink-0 text-emerald-400" />
                        <span className="truncate">{folderProgress || 'Déposer un dossier complet'}</span>
                        <input
                          type="file"
                          className="hidden"
                          multiple
                          disabled={uploading}
                          onChange={handleFolderUpload}
                          {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Dossiers */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setSelectedFolder('')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${!selectedFolder ? curVis.pillActive : 'bg-slate-950/70 border border-white/10 text-slate-300 hover:bg-slate-800'}`}
                    >
                      Tous les dossiers ({documents.length})
                    </button>
                    {folders.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFolder(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition ${selectedFolder === f.id ? curVis.pillActive : 'bg-slate-950/70 border border-white/10 text-slate-300 hover:bg-slate-800'}`}
                      >
                        <FolderOpen className="w-3.5 h-3.5" /> {f.name}
                      </button>
                    ))}
                    <form onSubmit={handleCreateFolder} className="inline-flex items-center gap-1.5 ml-auto">
                      <input
                        type="text"
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        placeholder="Nouveau dossier..."
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950/85 border border-white/15 text-xs text-white w-40"
                      />
                      <button type="submit" className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white inline-flex items-center gap-1 transition ${curVis.btn}`}>
                        <Plus className="w-3.5 h-3.5" /> Créer
                      </button>
                    </form>
                  </div>
                </div>
              </div>

              {/* Barre de classement, filtres par type/catégorie et tri intelligent */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-slate-400 font-semibold mr-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Type :
                  </span>
                  {(
                    [
                      ['ALL', 'Tous'],
                      ['DOC', 'Docs'],
                      ['VIDEO', 'Vidéos'],
                      ['IMAGE', 'Images'],
                      ['SOFTWARE', 'Logiciels & ZIP'],
                      ['BIM', 'BIM / CAO'],
                    ] as [DocFileKind, string][]
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDocTypeFilter(k)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition ${
                        docTypeFilter === k ? curVis.pillActive : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={docCategoryFilter}
                    onChange={(e) => setDocCategoryFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="ALL">Toutes catégories</option>
                    {curVis.categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <select
                    value={docSort}
                    onChange={(e) => setDocSort(e.target.value as DocSortMode)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="recent">Tri : Plus récents</option>
                    <option value="name_asc">Tri : Nom A → Z</option>
                    <option value="name_desc">Tri : Nom Z → A</option>
                    <option value="size_desc">Tri : Plus volumineux</option>
                    <option value="size_asc">Tri : Plus légers</option>
                  </select>
                  {folders.length === 0 && (
                    <button
                      type="button"
                      onClick={handleCreateDefaultFolders}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 font-bold"
                    >
                      + Dossiers types
                    </button>
                  )}
                </div>
              </div>

              {/* Liste des documents */}
              <div className={`bg-slate-900 border rounded-2xl overflow-hidden shadow-lg ${curVis.border}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-950 text-slate-400 text-left">
                      <tr>
                        <th className="py-3 px-4">Document ({visibleDocuments.length})</th>
                        <th className="py-3 px-4">Type &amp; Catégorie</th>
                        <th className="py-3 px-4">Version</th>
                        <th className="py-3 px-4 text-right">Taille</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {visibleDocuments.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 px-4 text-center">
                            <div className="inline-flex flex-col items-center gap-2 max-w-md mx-auto">
                              <span className={`w-2.5 h-2.5 rounded-full ${curVis.dot}`} />
                              <div className="text-sm font-bold text-slate-200">
                                {documents.length === 0
                                  ? `Espace ${curEnt?.name || selectedEntity} prêt à recevoir vos archives`
                                  : 'Aucun document ne correspond à ces filtres'}
                              </div>
                              <p className="text-xs text-slate-400">
                                Déposez un fichier (PDF, Office, Vidéo MP4/MOV, Logiciel EXE/APK/ZIP, Plan BIM) ou un dossier complet jusqu’à 500 Mo.
                              </p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        visibleDocuments.map((doc) => {
                          const kind = classifyDocKind(doc);
                          const km = FILE_KIND_META[kind];
                          return (
                          <tr key={doc.id} className="hover:bg-slate-800/40">
                            <td className="py-3 px-4">
                              <div className="font-bold text-white flex items-center gap-2">
                                {kind === 'VIDEO' ? (
                                  <Film className="w-4 h-4 text-rose-400 shrink-0" />
                                ) : kind === 'SOFTWARE' ? (
                                  <Package className="w-4 h-4 text-violet-400 shrink-0" />
                                ) : kind === 'IMAGE' ? (
                                  <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                                ) : (
                                  <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                                )}
                                <span className="truncate max-w-xs sm:max-w-md">{doc.title}</span>
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono mt-0.5">{doc.original_name}</div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${km.badgeCls}`}>{km.label}</span>
                                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 font-semibold">{doc.category}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-sky-300">v{doc.current_version}</td>
                            <td className="py-3 px-4 text-right font-mono text-slate-300">{formatBytesFr(doc.size_bytes)}</td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button type="button" onClick={() => handleDownload(doc)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-white" title="Télécharger">
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={() => openVersionsModal(doc)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-white" title="Historique des versions">
                                  <History className="w-3.5 h-3.5" />
                                </button>
                                <label className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600 text-white cursor-pointer" title="Déposer une nouvelle version">
                                  <Layers className="w-3.5 h-3.5" />
                                  <input type="file" className="hidden" onChange={(e) => handleUploadNewVersion(doc, e)} />
                                </label>
                                <button type="button" onClick={() => { setShareDoc(doc); setShareLinkResult(''); setShareMode('internal'); }} className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-white" title="Partager ou envoyer">
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            );
          })()}

          {tab === 'users' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-white">Collaborateurs & droits d’accès</h2>
                <div className="divide-y divide-slate-800 text-xs">
                  {users.length === 0 ? (
                    <p className="text-slate-500 py-6 text-center">Connectez-vous en tant que DG ou Responsable d’entité pour gérer les collaborateurs.</p>
                  ) : (
                    users.map((u) => (
                      <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-white">{u.full_name}</div>
                          <div className="text-slate-400">{u.email}</div>
                        </div>
                        <div className="text-right">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold text-[10px]">{u.role}</span>
                          <div className="text-[11px] text-slate-400 mt-0.5">{u.entity_id}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-white">Ajouter un collaborateur</h3>
                <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
                  <input type="text" required placeholder="Nom complet" value={newUserForm.fullName} onChange={(e) => setNewUserForm((p) => ({ ...p, fullName: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white" />
                  <input type="email" required placeholder="Email professionnel" value={newUserForm.email} onChange={(e) => setNewUserForm((p) => ({ ...p, email: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white" />
                  <input type="password" required minLength={8} placeholder="Mot de passe initial (8 car. min)" value={newUserForm.password} onChange={(e) => setNewUserForm((p) => ({ ...p, password: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={newUserForm.role} onChange={(e) => setNewUserForm((p) => ({ ...p, role: e.target.value as GedRole }))} className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
                      <option value="COLLABORATOR">Collaborateur</option>
                      <option value="ENTITY_ADMIN">Responsable entité</option>
                      <option value="AUDITOR">Lecteur / Audit</option>
                      {sessionUser.role === 'DG' && <option value="DG">Direction Générale</option>}
                    </select>
                    <select value={newUserForm.entityId} onChange={(e) => setNewUserForm((p) => ({ ...p, entityId: e.target.value }))} className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white">
                      {entities.map((ent) => <option key={ent.id} value={ent.id}>{ent.name}</option>)}
                    </select>
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold">
                    Créer l’accès collaborateur
                  </button>
                </form>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-white">Alertes & notifications GED</h2>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">Aucune alerte pour le moment.</p>
              ) : (
                <div className="divide-y divide-slate-800 text-xs">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-bold text-white">{n.title}</div>
                        <div className="text-slate-400 mt-0.5">{n.body}</div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">{String(n.created_at).slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'audit' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-white">Journal d’audit immuable (CDP Sénégal / OHADA)</h2>
              <div className="divide-y divide-slate-800 text-xs">
                {auditLogs.length === 0 ? (
                  <p className="text-slate-500 py-8 text-center">Aucune entrée d’audit enregistrée pour cette entité.</p>
                ) : (
                  auditLogs.map((l) => (
                    <div key={l.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-emerald-300 font-bold mr-2">{l.action}</span>
                        <span className="text-slate-300">{l.actor_email || 'Système'}</span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500">{new Date(l.created_at).toLocaleString('fr-FR')}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal Versions */}
      {versionsDoc && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">Versions · {versionsDoc.title}</h3>
              <button type="button" onClick={() => setVersionsDoc(null)} className="text-slate-400 hover:text-white text-lg">&times;</button>
            </div>
            <div className="divide-y divide-slate-800 text-xs max-h-64 overflow-y-auto">
              {versionsList.map((v) => (
                <div key={v.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sky-300">Version v{v.version_number} · <span className="text-white font-normal">{v.original_name}</span></div>
                    <div className="text-slate-400 text-[11px]">{v.change_note} · {v.uploaded_by_name || ''}</div>
                  </div>
                  <span className="font-mono text-slate-400">{formatBytesFr(v.size_bytes)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Partage Interne (7 entités) & Externe (Lien, E-mail, WhatsApp) */}
      {shareDoc && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-extrabold text-white text-sm truncate">Partager / Envoyer : {shareDoc.title}</h3>
                <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">{shareDoc.original_name} ({formatBytesFr(shareDoc.size_bytes)})</p>
              </div>
              <button type="button" onClick={() => setShareDoc(null)} className="text-slate-400 hover:text-white text-lg leading-none">&times;</button>
            </div>

            {/* Sélecteur mode Interne vs Externe */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => { setShareMode('internal'); setShareLinkResult(''); }}
                className={`py-2 rounded-lg font-bold transition ${shareMode === 'internal' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Entreprise du groupe (7 entités)
              </button>
              <button
                type="button"
                onClick={() => { setShareMode('external'); setShareLinkResult(''); }}
                className={`py-2 rounded-lg font-bold transition ${shareMode === 'external' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Entreprise externe (Lien / E-mail)
              </button>
            </div>

            {/* Durée de validité commune */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Durée de validité</label>
                <select
                  value={shareExpiresHours}
                  onChange={(e) => setShareExpiresHours(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                >
                  <option value={24}>24 heures</option>
                  <option value={72}>72 heures (3 jours)</option>
                  <option value={168}>7 jours</option>
                  <option value={720}>30 jours</option>
                  <option value={0}>Sans expiration</option>
                </select>
              </div>
              {shareMode === 'internal' && (
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Permission</label>
                  <select
                    value={sharePermission}
                    onChange={(e) => setSharePermission(e.target.value as 'READ' | 'DOWNLOAD' | 'EDIT')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="DOWNLOAD">Lecture + Téléchargement</option>
                    <option value="READ">Lecture seule</option>
                    <option value="EDIT">Collaboration (Édition)</option>
                  </select>
                </div>
              )}
            </div>

            {shareMode === 'internal' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Entité destinataire du groupe Magatte Niang</label>
                  <select
                    value={shareTargetEntity}
                    onChange={(e) => setShareTargetEntity(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    {ALL_GROUP_ENTITIES.map((ent) => (
                      <option key={ent.id} value={ent.id}>{ent.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreateShare(false)}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold inline-flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" /> Partager dans l’espace de cette entité
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">E-mail destinataire (optionnel)</label>
                    <input
                      type="email"
                      value={shareRecipientEmail}
                      onChange={(e) => setShareRecipientEmail(e.target.value)}
                      placeholder="contact@entreprise.sn"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">WhatsApp destinataire (optionnel)</label>
                    <input
                      type="tel"
                      value={shareRecipientPhone}
                      onChange={(e) => setShareRecipientPhone(e.target.value)}
                      placeholder="+22177..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreateShare(true)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-2"
                >
                  <Share2 className="w-3.5 h-3.5" /> Générer un lien de téléchargement sécurisé
                </button>
              </div>
            )}

            {shareLinkResult && (
              <div className="p-3 rounded-xl bg-slate-950 border border-emerald-600/60 space-y-2.5">
                <div className="text-emerald-300 font-mono text-[11px] break-all">{shareLinkResult}</div>
                {shareLinkResult.startsWith('http') && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(shareLinkResult);
                        notify('Lien sécurisé copié dans le presse-papiers.');
                      }}
                      className="py-2 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copier le lien
                    </button>
                    <a
                      href={`mailto:${encodeURIComponent(shareRecipientEmail)}?subject=${encodeURIComponent(`Partage document GED Magatte Niang : ${shareDoc.title}`)}&body=${encodeURIComponent(`Bonjour,\n\nVous avez reçu un fichier partagé depuis la GED Écosystème Magatte Niang :\nDocument : ${shareDoc.title} (${shareDoc.original_name})\nLien de téléchargement sécurisé : ${shareLinkResult}\n\nCordialement,\n${sessionUser?.fullName || 'Écosystème Magatte Niang'}`)}`}
                      className="py-2 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" /> Envoyer e-mail
                    </a>
                    <a
                      href={`https://wa.me/${shareRecipientPhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(`Bonjour, voici le lien sécurisé pour télécharger « ${shareDoc.title} » (GED Magatte Niang) : ${shareLinkResult}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
