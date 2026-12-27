'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Search, Calculator, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { evaluateCellFormula } from '@/lib/storageQuotas';

export interface P2mSearchableProduct {
  id: string;
  ref: string;
  name: string;
  category: string;
  subCategory: string;
  brand: string;
  dimensions: string;
  unit: string;
  indicativePriceFCFA: number;
  availability: string;
}

export function P2mArticleSearchView({
  products,
  onSelectForQuote,
}: {
  products: P2mSearchableProduct[];
  onSelectForQuote: () => void;
}) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))).sort(),
    [products]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return `${p.ref} ${p.name} ${p.category} ${p.subCategory} ${p.brand} ${p.dimensions}`
        .toLowerCase()
        .includes(q);
    });
  }, [products, query, categoryFilter]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Search className="w-5 h-5 text-sky-400" />
              Recherche rapide d’articles P2M
            </h2>
            <p className="text-xs text-slate-400">
              Retrouvez instantanément un article par référence, nom, marque, dimensions ou catégorie.
            </p>
          </div>
          <span className="rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 px-3 py-1 text-xs font-bold">
            {results.length} / {products.length} articles
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher par référence, carreau 60x60, mitigeur, colle, marque..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-xs text-white"
          >
            <option value="ALL">Toutes les catégories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-left text-slate-400">
                <th className="py-2.5 px-3">Réf.</th>
                <th className="py-2.5 px-3">Article</th>
                <th className="py-2.5 px-3">Catégorie</th>
                <th className="py-2.5 px-3">Dimensions</th>
                <th className="py-2.5 px-3 text-right">Prix indicatif</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {results.slice(0, 60).map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/40">
                  <td className="py-2 px-3 font-mono font-bold text-sky-300">{p.ref}</td>
                  <td className="py-2 px-3 font-semibold text-white">{p.name}</td>
                  <td className="py-2 px-3 text-slate-300">{p.category}</td>
                  <td className="py-2 px-3 text-slate-400">{p.dimensions || '—'}</td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-emerald-300">
                    {(Number(p.indicativePriceFCFA) || 0).toLocaleString('fr-FR')} F / {p.unit}
                  </td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={onSelectForQuote}
                      className="rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 px-2.5 py-1 font-bold"
                    >
                      Créer devis
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface DailyCalcRow {
  id: string;
  date: string;
  label: string;
  qtyExpr: string;
  unitPriceExpr: string;
  extraExpr: string;
}

export function P2mDailyCalcJournalView({
  storageKey = 'mn_p2m_daily_calc_rows_v1',
  entityLabel = 'P2M Showroom',
}: {
  storageKey?: string;
  entityLabel?: string;
} = {}) {
  const key = storageKey;
  const [rows, setRows] = useState<DailyCalcRow[]>([
    {
      id: 'd-1',
      date: new Date().toISOString().slice(0, 10),
      label: entityLabel === 'P2M Showroom' ? 'Vente carreaux 60x60 + colle' : `Suivi journalier ${entityLabel}`,
      qtyExpr: '=25+5',
      unitPriceExpr: '6000',
      extraExpr: '=15000',
    },
  ]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setRows(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: DailyCalcRow[]) => {
    setRows(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const updateRow = (id: string, field: keyof DailyCalcRow, value: string) => {
    persist(rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const addRow = () => {
    persist([
      ...rows,
      {
        id: `d-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        label: '',
        qtyExpr: '1',
        unitPriceExpr: '0',
        extraExpr: '0',
      },
    ]);
  };

  const grandTotal = rows.reduce((sum, r) => {
    const q = evaluateCellFormula(r.qtyExpr).value;
    const pu = evaluateCellFormula(r.unitPriceExpr).value;
    const ex = evaluateCellFormula(r.extraExpr).value;
    return sum + q * pu + ex;
  }, 0);

  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-400" />
            Suivi journalier P2M avec calculs dans les cellules
          </h2>
          <p className="text-xs text-slate-400">
            Saisissez directement des nombres ou des formules dans chaque cellule (ex. <code className="text-emerald-300">=15*6000</code>, <code className="text-emerald-300">=120000+35000</code>, <code className="text-emerald-300">=(10+5)*2500</code>).
          </p>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2"
        >
          <Plus className="w-4 h-4" /> Ajouter une ligne
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-left text-slate-400">
              <th className="py-2 px-2">Date</th>
              <th className="py-2 px-2">Libellé / Opération du jour</th>
              <th className="py-2 px-2">Quantité (ou formule)</th>
              <th className="py-2 px-2">Prix unitaire (ou formule)</th>
              <th className="py-2 px-2">Ajustement / Frais (ou formule)</th>
              <th className="py-2 px-2 text-right">Total calculé</th>
              <th className="py-2 px-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {rows.map((r) => {
              const qRes = evaluateCellFormula(r.qtyExpr);
              const puRes = evaluateCellFormula(r.unitPriceExpr);
              const exRes = evaluateCellFormula(r.extraExpr);
              const lineTotal = qRes.value * puRes.value + exRes.value;
              return (
                <tr key={r.id}>
                  <td className="py-2 px-2">
                    <input
                      type="date"
                      value={r.date}
                      onChange={(e) => updateRow(r.id, 'date', e.target.value)}
                      className="rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-white"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={r.label}
                      onChange={(e) => updateRow(r.id, 'label', e.target.value)}
                      placeholder="Vente / encaissement..."
                      className="w-full min-w-[180px] rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-white"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={r.qtyExpr}
                      onChange={(e) => updateRow(r.id, 'qtyExpr', e.target.value)}
                      className="w-28 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-right font-mono text-sky-300"
                    />
                    {qRes.isFormula && (
                      <div className="text-[10px] text-emerald-400 text-right font-mono">= {qRes.value}</div>
                    )}
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={r.unitPriceExpr}
                      onChange={(e) => updateRow(r.id, 'unitPriceExpr', e.target.value)}
                      className="w-32 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-right font-mono text-amber-300"
                    />
                    {puRes.isFormula && (
                      <div className="text-[10px] text-emerald-400 text-right font-mono">
                        = {puRes.value.toLocaleString('fr-FR')}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={r.extraExpr}
                      onChange={(e) => updateRow(r.id, 'extraExpr', e.target.value)}
                      className="w-32 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-right font-mono text-slate-200"
                    />
                    {exRes.isFormula && (
                      <div className="text-[10px] text-emerald-400 text-right font-mono">
                        = {exRes.value.toLocaleString('fr-FR')}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-extrabold text-emerald-300 whitespace-nowrap">
                    {Math.round(lineTotal).toLocaleString('fr-FR')} FCFA
                  </td>
                  <td className="py-2 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => persist(rows.filter((x) => x.id !== r.id))}
                      className="p-1 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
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

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
        <span className="text-xs text-slate-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Calculs automatiques enregistrés
        </span>
        <div className="text-sm font-extrabold text-white">
          Total général :{' '}
          <span className="font-mono text-emerald-400">
            {Math.round(grandTotal).toLocaleString('fr-FR')} FCFA
          </span>
        </div>
      </div>
    </div>
  );
}
