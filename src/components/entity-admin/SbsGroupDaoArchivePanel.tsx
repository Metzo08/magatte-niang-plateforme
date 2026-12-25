'use client';

import React, { useEffect, useState } from 'react';
import {
  FolderUp,
  FileText,
  FileSpreadsheet,
  Upload,
  Trash2,
  FolderKanban,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

interface ArchivedFileEntry {
  id: string;
  name: string;
  relativePath: string;
  sizeBytes: number;
  fileType: 'PDF' | 'Word' | 'Excel' | 'Autre';
  uploadedUrl?: string;
  addedAt: string;
}

interface DaoArchiveFolder {
  id: string;
  folderName: string;
  category: 'DAO' | 'Devis' | 'Offre technique' | 'Offre financière';
  client: string;
  files: ArchivedFileEntry[];
  createdAt: string;
}

function detectDocKind(name: string): ArchivedFileEntry['fileType'] {
  const low = name.toLowerCase();
  if (low.endsWith('.pdf')) return 'PDF';
  if (low.endsWith('.doc') || low.endsWith('.docx')) return 'Word';
  if (low.endsWith('.xls') || low.endsWith('.xlsx') || low.endsWith('.csv')) return 'Excel';
  return 'Autre';
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export function SbsGroupDaoArchivePanel({ entityId = 'sbs-group' }: { entityId?: string }) {
  const storageKey = `mn_dao_archive_${entityId}`;
  const [folders, setFolders] = useState<DaoArchiveFolder[]>([]);
  const [clientName, setClientName] = useState('');
  const [category, setCategory] = useState<DaoArchiveFolder['category']>('DAO');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFolders(parsed);
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const persist = (next: DaoArchiveFolder[]) => {
    setFolders(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const uploadSingleFile = async (file: File): Promise<string | undefined> => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('entityId', entityId);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (res.ok) {
        const d = await res.json();
        return d.url || d.fileUrl || undefined;
      }
    } catch {
      // keep local metadata even if upload endpoint rejects large binary
    }
    return undefined;
  };

  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;
    setBusy(true);
    setNotice('');

    const firstRel = (fileList[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
    const inferredFolder = firstRel.includes('/') ? firstRel.split('/')[0] : `Dossier_${category}_${new Date().toISOString().slice(0, 10)}`;

    const entries: ArchivedFileEntry[] = [];
    for (const f of fileList) {
      const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      const uploadedUrl = await uploadSingleFile(f);
      entries.push({
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        relativePath: rel,
        sizeBytes: f.size,
        fileType: detectDocKind(f.name),
        uploadedUrl,
        addedAt: new Date().toISOString(),
      });
    }

    const newFolder: DaoArchiveFolder = {
      id: `dao-${Date.now()}`,
      folderName: inferredFolder,
      category,
      client: clientName.trim() || 'Dossier général SB-S GROUP',
      files: entries,
      createdAt: new Date().toLocaleDateString('fr-FR'),
    };
    persist([newFolder, ...folders]);
    setClientName('');
    setNotice(`Dossier « ${inferredFolder} » archivé (${entries.length} fichier${entries.length > 1 ? 's' : ''}).`);
    setBusy(false);
    e.target.value = '';
  };

  const handleReplaceOfferFile = async (
    folderId: string,
    fileId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const uploadedUrl = await uploadSingleFile(file);
    const next = folders.map((fold) => {
      if (fold.id !== folderId) return fold;
      return {
        ...fold,
        files: fold.files.map((item) =>
          item.id === fileId
            ? {
                ...item,
                name: file.name,
                sizeBytes: file.size,
                fileType: detectDocKind(file.name),
                uploadedUrl: uploadedUrl || item.uploadedUrl,
                addedAt: new Date().toISOString(),
              }
            : item
        ),
      };
    });
    persist(next);
    setNotice(`Offre remplacée avec succès par « ${file.name} » (${detectDocKind(file.name)}).`);
    setBusy(false);
    e.target.value = '';
  };

  const handleAddOfferFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;
    setBusy(true);
    const entries: ArchivedFileEntry[] = [];
    for (const f of fileList) {
      const uploadedUrl = await uploadSingleFile(f);
      entries.push({
        id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        relativePath: f.name,
        sizeBytes: f.size,
        fileType: detectDocKind(f.name),
        uploadedUrl,
        addedAt: new Date().toISOString(),
      });
    }
    const newFolder: DaoArchiveFolder = {
      id: `off-${Date.now()}`,
      folderName: `${category} · ${clientName.trim() || new Date().toLocaleDateString('fr-FR')}`,
      category,
      client: clientName.trim() || 'Marché / Appel d’offres',
      files: entries,
      createdAt: new Date().toLocaleDateString('fr-FR'),
    };
    persist([newFolder, ...folders]);
    setClientName('');
    setNotice(`${entries.length} fichier(s) PDF / Word / Excel enregistré(s) dans l'archivage.`);
    setBusy(false);
    e.target.value = '';
  };

  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-emerald-400" />
            Archivage DAO / Devis (par dossier) &amp; Offres Technique / Financière (PDF, Word, Excel)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Chargez un dossier complet en un clic ou remplacez une offre technique/financière au format PDF, Word (.doc/.docx) ou Excel (.xls/.xlsx).
          </p>
        </div>
        {busy && (
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300 font-semibold">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Chargement en cours...
          </span>
        )}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-300 mb-1">Type d’archive</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as DaoArchiveFolder['category'])}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
          >
            <option value="DAO">Archivage DAO</option>
            <option value="Devis">Archivage Devis</option>
            <option value="Offre technique">Offre technique (PDF / Word / Excel)</option>
            <option value="Offre financière">Offre financière (PDF / Word / Excel)</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-300 mb-1">Client / Marché / Référence</label>
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Ex : DAO Ministère des Infrastructures · Lot 2 Génie Civil"
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 cursor-pointer transition">
          <FolderUp className="w-4 h-4" />
          <span>Charger un dossier complet (DAO / Devis)</span>
          <input
            type="file"
            multiple
            // @ts-expect-error webkitdirectory is supported by Chromium/Edge/Firefox/Safari
            webkitdirectory=""
            directory=""
            onChange={handleFolderUpload}
            className="hidden"
          />
        </label>

        <label className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2.5 cursor-pointer transition">
          <Upload className="w-4 h-4" />
          <span>Charger une offre (PDF, Word, Excel)</span>
          <input
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv"
            onChange={handleAddOfferFiles}
            className="hidden"
          />
        </label>
      </div>

      {folders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
          Aucun dossier DAO / Devis archivé pour le moment. Utilisez les boutons ci-dessus pour charger un dossier entier ou une offre PDF, Word ou Excel.
        </div>
      ) : (
        <div className="space-y-3">
          {folders.map((fold) => (
            <div key={fold.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold mr-2">
                    {fold.category}
                  </span>
                  <span className="text-sm font-bold text-white">{fold.folderName}</span>
                  <span className="text-xs text-slate-400 ml-2">· {fold.client} ({fold.createdAt})</span>
                </div>
                <button
                  type="button"
                  onClick={() => persist(folders.filter((x) => x.id !== fold.id))}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
                  title="Supprimer le dossier"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-slate-800/80">
                {fold.files.map((f) => (
                  <div key={f.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {f.fileType === 'Excel' ? (
                        <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                      )}
                      <span className="font-semibold text-slate-200 truncate">{f.relativePath || f.name}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-300">
                        {f.fileType} · {formatSize(f.sizeBytes)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {f.uploadedUrl && (
                        <a
                          href={f.uploadedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 px-2.5 py-1 text-[11px] font-bold"
                        >
                          Ouvrir
                        </a>
                      )}
                      <label className="rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 px-2.5 py-1 text-[11px] font-bold cursor-pointer">
                        Changer (PDF/Word/Excel)
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv"
                          onChange={(ev) => handleReplaceOfferFile(fold.id, f.id, ev)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
