'use client';

import React, { useEffect, useState } from 'react';
import { Calculator, Info, ShoppingCart, Save } from 'lucide-react';
import type { SbsErpComputedReport } from '@/lib/sbsErpCalc';
import type { SbsProductItem } from '@/lib/sbsErpDefaults';
import { fmtFCFA, fmtNum, fmtPct } from './sbsFormat';

interface AdminCostOverride {
  mode: 'production' | 'achat';
  purchaseCostFCFA: number;
  adminCostPriceFCFA: number;
  operatingChargePerUnitFCFA: number;
}

const STORAGE_KEY = 'sbs_industrie_admin_cost_overrides_v1';

export default function SbsPrixRevientTab({
  products,
  computed,
  onApplyPriceToCatalog,
}: {
  products: SbsProductItem[];
  computed: SbsErpComputedReport;
  onApplyPriceToCatalog: (product: SbsProductItem, newPrice: number) => Promise<void>;
}) {
  const [overrides, setOverrides] = useState<Record<string, AdminCostOverride>>({});
  const [globalOperatingCharges, setGlobalOperatingCharges] = useState<number>(0);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.overrides) setOverrides(parsed.overrides);
        if (typeof parsed?.globalOperatingCharges === 'number') {
          setGlobalOperatingCharges(parsed.globalOperatingCharges);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const persist = (nextOverrides: Record<string, AdminCostOverride>, nextCharges = globalOperatingCharges) => {
    setOverrides(nextOverrides);
    setGlobalOperatingCharges(nextCharges);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ overrides: nextOverrides, globalOperatingCharges: nextCharges })
      );
      setSavedMsg('Coûts de revient et marges enregistrés.');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch {
      // ignore
    }
  };

  const updateOverride = (code: string, patch: Partial<AdminCostOverride>, fallbackCost: number) => {
    const cur = overrides[code] || {
      mode: 'production' as const,
      purchaseCostFCFA: 0,
      adminCostPriceFCFA: Math.round(fallbackCost),
      operatingChargePerUnitFCFA: 0,
    };
    const next: AdminCostOverride = { ...cur, ...patch };
    // Si l'article est acheté (ex : achat de briques/hourdis/pavés), le coût d'achat devient automatiquement le coût de revient
    if (patch.purchaseCostFCFA !== undefined && patch.purchaseCostFCFA > 0) {
      next.mode = 'achat';
      next.adminCostPriceFCFA = patch.purchaseCostFCFA;
    } else if (next.mode === 'achat' && next.purchaseCostFCFA > 0) {
      next.adminCostPriceFCFA = next.purchaseCostFCFA;
    }
    persist({ ...overrides, [code]: next });
  };

  const summaryRows = computed.costRows.map((c) => {
    const prod = products.find((p) => p.id === c.productId);
    const ov = overrides[c.code];
    const effectiveCost =
      ov && ov.mode === 'achat' && ov.purchaseCostFCFA > 0
        ? ov.purchaseCostFCFA
        : ov && ov.adminCostPriceFCFA > 0
        ? ov.adminCostPriceFCFA
        : c.totalCostPricePerUnit;
    const sellingPrice = Number(prod?.sellingPriceFCFA) || Math.round(c.suggestedPrice35);
    const grossMarginUnit = sellingPrice - effectiveCost;
    const opChargeUnit = ov?.operatingChargePerUnitFCFA || 0;
    const netMarginUnit = grossMarginUnit - opChargeUnit;
    const marginRate = sellingPrice > 0 ? (grossMarginUnit / sellingPrice) * 100 : 0;
    return { c, prod, ov, effectiveCost, sellingPrice, grossMarginUnit, opChargeUnit, netMarginUnit, marginRate };
  });

  const avgMarginRate = summaryRows.length
    ? summaryRows.reduce((s, r) => s + r.marginRate, 0) / summaryRows.length
    : 0;

  return (
    <div className="space-y-5">
      {/* Saisie Admin : Coût d'achat / Prix de revient, Marge brute & Charges d'exploitation */}
      <div className="bg-white dark:bg-brand-800 border border-neutral-200 dark:border-brand-700 rounded-l p-5 space-y-4 shadow-elev-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-title font-bold text-lg text-brand-900 dark:text-white flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-accent-500" />
              Saisie Admin · Coût de revient, Achat de briques, Marge brute &amp; Charges d&apos;exploitation
            </h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
              L&apos;admin saisit directement le prix de revient ou le <strong>coût d&apos;achat</strong> (ex : achat de briques, hourdis ou pavés : le coût d&apos;achat devient automatiquement le coût de revient unitaire).
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs">
              <label className="block text-[10px] font-bold uppercase text-neutral-500">Charges d&apos;exploitation mensuelles (FCFA)</label>
              <input
                type="number"
                value={globalOperatingCharges}
                onChange={(e) => persist(overrides, Number(e.target.value) || 0)}
                className="w-40 px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-brand-700 bg-amber-50/70 dark:bg-brand-950 font-mono text-right font-bold"
              />
            </div>
            {savedMsg && (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                <Save className="w-3.5 h-3.5" /> {savedMsg}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-3.5">
            <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Taux de marge brute moyen</div>
            <div className="text-xl font-extrabold text-emerald-800 dark:text-emerald-200 font-mono mt-0.5">{avgMarginRate.toFixed(1)} %</div>
          </div>
          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3.5">
            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Charges d&apos;exploitation saisies</div>
            <div className="text-xl font-extrabold text-amber-800 dark:text-amber-200 font-mono mt-0.5">{fmtFCFA(globalOperatingCharges)}</div>
          </div>
          <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 p-3.5">
            <div className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">Articles en mode achat direct</div>
            <div className="text-xl font-extrabold text-sky-800 dark:text-sky-200 font-mono mt-0.5">
              {Object.values(overrides).filter((o) => o.mode === 'achat' && o.purchaseCostFCFA > 0).length} / {summaryRows.length}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-neutral-200 dark:border-brand-700 rounded-xl">
          <table className="w-full text-[11px]">
            <thead className="bg-slate-900 text-white text-left">
              <tr>
                <th className="py-2.5 px-2.5">Article</th>
                <th className="py-2.5 px-2">Origine</th>
                <th className="py-2.5 px-2 text-right">Coût d&apos;achat unitaire</th>
                <th className="py-2.5 px-2 text-right">Prix de revient retenu</th>
                <th className="py-2.5 px-2 text-right">Prix de vente</th>
                <th className="py-2.5 px-2 text-right">Marge brute / u</th>
                <th className="py-2.5 px-2 text-right">Charges expl. / u</th>
                <th className="py-2.5 px-2 text-right">Marge nette / u</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-brand-700">
              {summaryRows.map(({ c, ov, effectiveCost, sellingPrice, grossMarginUnit, opChargeUnit, netMarginUnit, marginRate }) => (
                <tr key={`ov-${c.code}`} className="hover:bg-neutral-50 dark:hover:bg-brand-900/40">
                  <td className="py-2 px-2.5 font-semibold whitespace-nowrap">{c.code} · {c.name}</td>
                  <td className="py-2 px-2">
                    <select
                      value={ov?.mode || 'production'}
                      onChange={(e) => updateOverride(c.code, { mode: e.target.value as 'production' | 'achat' }, c.totalCostPricePerUnit)}
                      className="px-2 py-1 rounded border border-neutral-300 dark:border-brand-700 bg-white dark:bg-brand-950 text-[11px] font-semibold"
                    >
                      <option value="production">Production usine</option>
                      <option value="achat">Achat externe (coût = achat)</option>
                    </select>
                  </td>
                  <td className="py-2 px-2 text-right">
                    <input
                      type="number"
                      min={0}
                      placeholder="Ex: 350"
                      value={ov?.purchaseCostFCFA || ''}
                      onChange={(e) => updateOverride(c.code, { purchaseCostFCFA: Number(e.target.value) || 0 }, c.totalCostPricePerUnit)}
                      className="w-24 px-2 py-1 text-right rounded border border-sky-300 dark:border-brand-700 bg-sky-50/70 dark:bg-brand-950 font-mono"
                    />
                  </td>
                  <td className="py-2 px-2 text-right">
                    <input
                      type="number"
                      min={0}
                      value={Math.round(effectiveCost)}
                      onChange={(e) => updateOverride(c.code, { adminCostPriceFCFA: Number(e.target.value) || 0, mode: 'production' }, c.totalCostPricePerUnit)}
                      className="w-24 px-2 py-1 text-right rounded border border-emerald-300 dark:border-brand-700 bg-emerald-50/70 dark:bg-brand-950 font-mono font-bold"
                    />
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-bold">{fmtFCFA(sellingPrice)}</td>
                  <td className={`py-2 px-2 text-right font-mono font-bold ${grossMarginUnit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600'}`}>
                    {fmtFCFA(grossMarginUnit)} <span className="text-[10px] opacity-75">({marginRate.toFixed(0)}%)</span>
                  </td>
                  <td className="py-2 px-2 text-right">
                    <input
                      type="number"
                      min={0}
                      value={opChargeUnit || ''}
                      placeholder="0"
                      onChange={(e) => updateOverride(c.code, { operatingChargePerUnitFCFA: Number(e.target.value) || 0 }, c.totalCostPricePerUnit)}
                      className="w-20 px-2 py-1 text-right rounded border border-amber-300 dark:border-brand-700 bg-amber-50/70 dark:bg-brand-950 font-mono"
                    />
                  </td>
                  <td className={`py-2 px-2 text-right font-mono font-extrabold ${netMarginUnit >= 0 ? 'text-brand-900 dark:text-white' : 'text-rose-600'}`}>
                    {fmtFCFA(netMarginUnit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-brand-800 border border-neutral-200 dark:border-brand-700 rounded-l p-5 space-y-2">
        <h2 className="font-title font-bold text-lg text-brand-900 dark:text-white flex items-center gap-2">
          <Calculator className="w-5 h-5 text-accent-500" />
          Prix de Revient Unitaire, Compacité &amp; Tarifs Conseillés
        </h2>
        <p className="text-xs text-neutral-600 dark:text-neutral-300">
          Calculé automatiquement à partir des formulations, rendements et du volume produit dans le mois. Les blocs{' '}
          <strong>pleins (15×20×40 &amp; 20×20×40)</strong> valident une compacité cible ≥ 85 %, les creux/hourdis entre 25 % et 78 %.
        </p>
      </div>

      <div className="bg-white dark:bg-brand-800 border border-neutral-200 dark:border-brand-700 rounded-l overflow-hidden shadow-elev-1">
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead className="bg-brand-900 text-white text-left">
              <tr>
                <th className="py-2.5 px-2.5">Code</th>
                <th className="py-2.5 px-2.5">Désignation</th>
                <th className="py-2.5 px-2 text-right">Rend. (u/sac)</th>
                <th className="py-2.5 px-2 text-right">Qté mois</th>
                <th className="py-2.5 px-2 text-right">Coût mat.</th>
                <th className="py-2.5 px-2 text-right">MOD/u</th>
                <th className="py-2.5 px-2 text-right">Poids</th>
                <th className="py-2.5 px-2 text-right">Compacité</th>
                <th className="py-2.5 px-2">Diagnostic</th>
                <th className="py-2.5 px-2 text-right">F. fixes/u</th>
                <th className="py-2.5 px-2.5 text-right bg-emerald-900">PRIX REVIENT</th>
                <th className="py-2.5 px-2 text-right">PV +30%</th>
                <th className="py-2.5 px-2 text-right">PV +35%</th>
                <th className="py-2.5 px-2 text-right">PV +40%</th>
                <th className="py-2.5 px-2 text-right">TTC 35%</th>
                <th className="py-2.5 px-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-brand-700">
              {computed.costRows.map((c) => {
                const prod = products.find((p) => p.id === c.productId);
                return (
                  <tr key={c.code} className="hover:bg-neutral-50 dark:hover:bg-brand-900/40">
                    <td className="py-2.5 px-2.5 font-mono font-bold text-brand-900 dark:text-white">
                      {c.code}
                    </td>
                    <td className="py-2.5 px-2.5 font-medium whitespace-nowrap">{c.name}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">{c.rendementPerSac}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">{fmtNum(c.qtyProducedMonth)}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {fmtFCFA(c.materialCostPerUnit, 1)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {fmtFCFA(c.modCostPerUnit, 1)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {fmtNum(c.weightKgPerUnit, 1)} kg
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-bold tabular-nums">
                      {fmtPct(c.compactness, 1)}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.compactnessLevel === 'ok'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : c.compactnessLevel === 'danger'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        }`}
                      >
                        {c.compactnessDiagnostic}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {fmtFCFA(c.fixedCostPerUnit, 1)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-bold tabular-nums bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200">
                      {fmtFCFA(c.totalCostPricePerUnit, 2)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {fmtNum(Math.round(c.suggestedPrice30))}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-bold tabular-nums text-brand-900 dark:text-white">
                      {fmtNum(Math.round(c.suggestedPrice35))}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {fmtNum(Math.round(c.suggestedPrice40))}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-accent-600">
                      {fmtNum(Math.round(c.suggestedPriceTTC35))}
                    </td>
                    <td className="py-2.5 px-2.5 text-right">
                      {prod && (
                        <button
                          type="button"
                          onClick={() => onApplyPriceToCatalog(prod, Math.round(c.suggestedPrice35))}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-brand-900 hover:bg-brand-800 text-white text-[10px] font-bold whitespace-nowrap"
                          title={`Mettre à jour le tarif public à ${Math.round(c.suggestedPrice35)} F`}
                        >
                          +35%
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-brand-50 dark:bg-brand-900 font-bold border-t-2 border-brand-900 dark:border-brand-600">
              <tr>
                <td colSpan={3} className="py-3 px-2.5">TOTAL / MOYENNE PONDÉRÉE</td>
                <td className="py-3 px-2 text-right font-mono tabular-nums">
                  {fmtNum(computed.costTotals.totalProducedUnits)}
                </td>
                <td colSpan={6} />
                <td className="py-3 px-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                  {fmtFCFA(computed.costTotals.weightedAvgCostPrice, 2)}
                </td>
                <td colSpan={5} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Notes pédagogiques Excel préservées */}
      <div className="bg-brand-50 dark:bg-brand-900/50 border border-brand-200 dark:border-brand-700 rounded-l p-4 text-xs text-neutral-700 dark:text-neutral-300 space-y-1">
        <div className="font-bold text-brand-900 dark:text-white flex items-center gap-1.5">
          <Info className="w-4 h-4 text-brand-500" /> Notes techniques de calcul
        </div>
        <p>• Les frais fixes par unité dépendent du volume produit dans le mois (frais fixes ÷ production du mois) : plus vous produisez, plus ce poste baisse.</p>
        <p>• Contrôle de compacité : un bloc PLEIN doit approcher 85–100 % ; un bloc CREUX ou HOURDIS reste entre 25 % et 78 %.</p>
        <p>• Ce tableau calcule le prix de revient théorique d&apos;après la formulation ; le Compte de Résultat utilise les consommations réelles saisies dans le Journalier.</p>
      </div>
    </div>
  );
}
