'use client';

import React, { useEffect, useState } from 'react';
import { useParams, notFound } from 'next/navigation';
import Link from 'next/link';
import {
  Layers,
  ShoppingCart,
  Check,
  Plus,
  ArrowLeft,
  Share2,
  FileText,
  ShieldCheck,
  MessageSquare,
  ChevronRight
} from 'lucide-react';
import { Breadcrumb } from '@/components/layout/Breadcrumb';
import PhotoLightbox from '@/components/common/PhotoLightbox';
import { PRODUCTS_P2M } from '@/data/initialData';
import { store } from '@/lib/store';
import type { Product } from '@/types';

export default function ProductDetailPage() {
  const params = useParams();
  const prodId = params?.id as string;

  const initialMatch = PRODUCTS_P2M.find((p) => p.id === prodId) || null;
  const [product, setProduct] = useState<Product | null>(initialMatch);
  const [loading, setLoading] = useState(!initialMatch);
  const [notFoundError, setNotFoundError] = useState(false);

  const [quantity, setQuantity] = useState(100);
  const [isAdded, setIsAdded] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/products/${encodeURIComponent(prodId)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        const p = json?.data || json;
        if (p && p.id) {
          setProduct(p);
        } else if (!initialMatch) {
          setNotFoundError(true);
        }
      })
      .catch(() => {
        if (active && !initialMatch) setNotFoundError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [prodId, initialMatch]);

  if (loading && !product) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-brand-900 flex items-center justify-center text-sm text-neutral-500">
        Chargement de la fiche produit...
      </div>
    );
  }

  if (notFoundError || !product) {
    notFound();
  }

  const handleAdd = () => {
    store.addToCart(product, quantity, 'p2m');
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2500);
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-brand-900 pb-16">
      <Breadcrumb
        items={[
          { label: 'Catalogue P2M', href: '/catalogue' },
          { label: product.name }
        ]}
      />

      <div className="max-w-editorial mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        
        <Link
          href="/catalogue"
          className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-brand-700 flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour au catalogue</span>
        </Link>

        {/* MAIN PRODUCT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 bg-white dark:bg-brand-850 border border-neutral-300 dark:border-brand-700 rounded-l p-6 sm:p-10 shadow-sm">
          
          {/* PRODUCT VISUAL (1:1 ZOOM § 30.2) */}
          <div className="lg:col-span-6 space-y-3">
            <div
              role="button"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => setLightboxIndex(0)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setLightboxIndex(0);
                }
              }}
              title="Cliquer pour agrandir et zoomer"
              className="relative h-72 sm:h-96 w-full rounded-m overflow-hidden bg-neutral-100 border border-neutral-200 dark:border-brand-700 cursor-pointer group"
            >
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute top-3 left-3 bg-brand-900/90 text-white font-mono text-xs px-2.5 py-1 rounded font-bold pointer-events-none">
                Réf : {product.ref}
              </div>
              <div className="absolute bottom-3 left-3 bg-emerald-600 text-white font-mono text-xs font-bold px-2.5 py-1 rounded pointer-events-none">
                {product.availability}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(0);
                }}
                aria-label="Zoomer sur le produit"
                className="absolute bottom-3 right-3 px-3 py-1.5 rounded-m bg-black/75 hover:bg-accent-500 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
              >
                Zoomer
              </button>
            </div>
          </div>

          {/* PRODUCT DETAILS */}
          <div className="lg:col-span-6 space-y-6 flex flex-col justify-between">
            
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono text-neutral-500">
                <span>{product.category}</span>
                <span>·</span>
                <span>Marque : <strong>{product.brand}</strong></span>
                <span>·</span>
                <span>Origine : {product.origin}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-title font-bold text-neutral-900 dark:text-white">
                {product.name}
              </h1>

              {/* INDICATIVE PRICE BOX */}
              <div className="p-4 bg-neutral-50 dark:bg-brand-900 rounded-m border border-neutral-200 dark:border-brand-700 space-y-1">
                <div className="flex items-baseline gap-2 font-mono text-2xl font-bold text-accent-500 tabular-nums">
                  <span>{product.indicativePriceFCFA.toLocaleString('fr-FR')} FCFA</span>
                  <span className="text-sm font-normal text-neutral-500">HT / {product.unit}</span>
                </div>
                <p className="text-xs text-neutral-500">
                  {product.leadTime} · tarifs négociés pour commandes de volumes BTP.
                </p>
              </div>

              {/* SPECS TABLE (dynamique selon la catégorie et les données réelles du produit) */}
              {(() => {
                const catText = `${product.category || ''} ${product.subCategory || ''} ${product.name || ''}`.toLowerCase();
                const isTile =
                  /(carrel|carreau|fa[iï]ence|mosa[iï]que|marbre|porcelaine|gr[eè]s|dalle|plinthe|sol\b)/.test(catText) ||
                  String(product.unit || '').toLowerCase() === 'm²';
                const cleanSpec = (val?: string | null, boilerplate?: RegExp): string => {
                  const s = String(val || '').trim();
                  if (!s) return '';
                  if (!isTile && boilerplate && boilerplate.test(s.toLowerCase())) return '';
                  return s;
                };

                const rows: Array<{ label: string; value: string; mono?: boolean }> = [
                  { label: 'Référence', value: product.ref, mono: true },
                  { label: 'Catégorie', value: product.category },
                ];
                if (product.subCategory && product.subCategory.toLowerCase() !== 'standard' && product.subCategory.toLowerCase() !== product.category.toLowerCase()) {
                  rows.push({ label: 'Gamme / Sous-catégorie', value: product.subCategory });
                }
                const dim = cleanSpec(product.dimensions, /^standard$/i);
                const mat = cleanSpec(product.material, /^gr[eè]s\s*c[eé]rame$/i);
                const fin = cleanSpec(product.finish, /^mat\s*\/\s*poli$/i);
                const col = cleanSpec(product.color, /^neutre$/i);
                const use = cleanSpec(product.usage, /^int[eé]rieur\s*\/\s*ext[eé]rieur$/i);
                const pack = cleanSpec(product.packaging, /^carton\s*\/\s*palette$/i);

                if (dim) rows.push({ label: 'Dimensions / Format', value: dim, mono: true });
                if (mat) rows.push({ label: isTile ? 'Matériau' : 'Matière / Composition', value: mat });
                if (fin) rows.push({ label: 'Finition', value: fin });
                if (col) rows.push({ label: 'Couleur', value: col });
                if (use) rows.push({ label: 'Usage recommandé', value: use });
                if (pack) rows.push({ label: 'Conditionnement', value: pack });
                rows.push({ label: 'Unité de vente', value: product.unit || 'pièce' });
                rows.push({ label: 'Disponibilité', value: product.availability || 'En stock' });

                return (
                  <div className="space-y-2 text-xs">
                    <h4 className="font-title font-bold tracking-wider text-neutral-500">
                      Caractéristiques & spécifications
                    </h4>
                    <div className="border border-neutral-200 dark:border-brand-700 rounded-m overflow-hidden divide-y divide-neutral-200 dark:divide-brand-800">
                      {rows.map((r, idx) => (
                        <div
                          key={r.label}
                          className={`flex justify-between gap-4 p-2.5 ${idx % 2 === 0 ? 'bg-neutral-50 dark:bg-brand-900' : ''}`}
                        >
                          <span className="text-neutral-500">{r.label} :</span>
                          <span className={`${r.mono ? 'font-mono font-bold' : 'font-medium'} text-right text-neutral-900 dark:text-white`}>
                            {r.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* ADD TO QUOTE CART */}
            <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-brand-700">
              <div className="flex items-center gap-3">
                <div className="w-32">
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                    Quantité ({product.unit})
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-brand-900 border border-neutral-300 dark:border-brand-700 rounded font-mono text-sm text-neutral-900 dark:text-white font-bold"
                  />
                </div>

                <div className="flex-1 self-end">
                  <button
                    type="button"
                    onClick={handleAdd}
                    className={`w-full py-2.5 px-4 rounded-m text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer ${
                      isAdded
                        ? 'bg-emerald-600 text-white'
                        : 'bg-accent-500 hover:bg-accent-600 text-white'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Quantité ajoutée au devis !</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Ajouter {quantity} {product.unit} au devis</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-2">
                <Link href="/panier?entite=p2m" className="font-bold text-brand-700 dark:text-brand-400 hover:underline">
                  Finaliser ma demande de devis P2M →
                </Link>
                <a
                  href={`https://wa.me/221783009090?text=Bonjour%20P2M,%20je%20souhaite%20des%20informations%20sur%20la%20reference%20${product.ref}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-600 font-semibold hover:underline flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Question WhatsApp</span>
                </a>
              </div>
            </div>

          </div>

        </div>

      </div>
      {lightboxIndex !== null && (
        <PhotoLightbox
          images={product.images.map((url) => ({ url, caption: `${product.name} (${product.ref})` }))}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
          title={product.name}
        />
      )}
    </div>
  );
}
