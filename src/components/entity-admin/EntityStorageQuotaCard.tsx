'use client';

import React from 'react';
import { HardDrive, Cloud } from 'lucide-react';
import {
  ECOSYSTEM_TOTAL_STORAGE_GB,
  getEntityStorageQuota,
} from '@/lib/storageQuotas';

export function EntityStorageQuotaCard({
  entityId,
  usedMB = 0,
  compact = false,
}: {
  entityId: string;
  usedMB?: number;
  compact?: boolean;
}) {
  const quota = getEntityStorageQuota(entityId);
  const usedGB = usedMB / 1024;
  const pct = Math.min(100, Math.round((usedGB / quota.quotaGB) * 1000) / 10);

  return (
    <div
      className={`rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/80 shadow-sm ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <HardDrive className="w-4 h-4" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
              Stockage Cloud R2 · {quota.label}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Quota alloué : <strong className="text-slate-800 dark:text-slate-200">{quota.quotaLabel}</strong> sur {ECOSYSTEM_TOTAL_STORAGE_GB / 1024} To écosystème ({quota.sharePct} %)
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 text-[11px] font-bold">
          <Cloud className="w-3 h-3" /> R2 prêt (0 FCFA bande passante)
        </span>
      </div>

      <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all"
          style={{ width: `${Math.max(2, pct)}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>Utilisé : {usedMB < 1024 ? `${usedMB.toFixed(1)} Mo` : `${usedGB.toFixed(2)} Go`}</span>
        <span>Disponible : {(quota.quotaGB - usedGB).toFixed(1)} Go</span>
      </div>
    </div>
  );
}
