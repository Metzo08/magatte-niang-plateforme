'use client';

import React, { useState } from 'react';
import { Globe, Images, ZoomIn, ChevronDown, ChevronUp, Ship } from 'lucide-react';
import PhotoLightbox from '@/components/common/PhotoLightbox';

const TOTAL_PGT_PHOTOS = 51;

const PGT_SOURCING_PHOTOS = Array.from({ length: TOTAL_PGT_PHOTOS }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return {
    url: `/images/pgt-sourcing/pgt-sourcing-${num}.jpg`,
    caption: `Matériaux & équipements importés PGT — Lot sourcing #${num}`,
  };
});

export default function PgtSourcingShowcase() {
  const [showAll, setShowAll] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visiblePhotos = showAll ? PGT_SOURCING_PHOTOS : PGT_SOURCING_PHOTOS.slice(0, 12);

  return (
    <section className="max-w-editorial mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-neutral-200 dark:border-brand-700">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 text-xs font-mono font-bold mb-2">
            <Ship className="w-3.5 h-3.5" />
            Sourcing réel PGT · Inde, Dubaï &amp; International
          </span>
          <h2 className="text-2xl sm:text-3xl font-title font-bold text-neutral-900 dark:text-white">
            Types de matériaux &amp; équipements importés par PGT
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1 max-w-2xl">
            Découvrez nos {TOTAL_PGT_PHOTOS} photographies réelles de matériaux, équipements techniques, finitions et chargements sourcés et importés par Polytech General Trading (PGT) pour nos clients et chantiers au Sénégal.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-100 dark:bg-brand-800 border border-neutral-200 dark:border-brand-700 text-xs font-semibold text-neutral-700 dark:text-neutral-200 shrink-0">
          <Images className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          <span>{TOTAL_PGT_PHOTOS} clichés authentiques</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {visiblePhotos.map((photo, idx) => (
          <figure
            key={photo.url}
            role="button"
            tabIndex={0}
            onClick={() => setLightboxIndex(idx)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setLightboxIndex(idx);
              }
            }}
            title="Cliquer pour agrandir en plein écran"
            className="group relative overflow-hidden rounded-xl border border-neutral-200 dark:border-brand-700 bg-neutral-100 dark:bg-brand-800 cursor-pointer shadow-xs hover:shadow-md hover:border-purple-500/60 transition-all"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-200 dark:bg-brand-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={photo.caption}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="w-3.5 h-3.5" />
              </div>
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-mono">
                #{String(idx + 1).padStart(2, '0')}
              </span>
            </div>
            <figcaption className="px-3 py-2 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 truncate bg-white dark:bg-brand-900/70">
              Matériaux importés PGT · #{String(idx + 1).padStart(2, '0')}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold shadow-sm transition-colors"
        >
          {showAll ? (
            <>
              <ChevronUp className="w-4 h-4" />
              <span>Réduire la galerie (12 aperçus)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              <span>Voir les {TOTAL_PGT_PHOTOS} photos du sourcing PGT</span>
            </>
          )}
        </button>

        <a
          href="https://wa.me/971527631629?text=Bonjour%20PGT%2C%20je%20souhaite%20un%20devis%20pour%20le%20sourcing%20et%20l%27importation%20de%20mat%C3%A9riaux."
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-brand-800 dark:hover:bg-brand-700 text-neutral-900 dark:text-white text-sm font-semibold border border-neutral-200 dark:border-brand-700 transition-colors"
        >
          <Globe className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          <span>Demander un devis sourcing PGT</span>
        </a>
      </div>

      {lightboxIndex !== null && (
        <PhotoLightbox
          images={PGT_SOURCING_PHOTOS}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
          title="Sourcing international PGT — Matériaux importés"
        />
      )}
    </section>
  );
}
