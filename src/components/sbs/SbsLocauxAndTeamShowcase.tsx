'use client';

import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Building2,
  Users,
  Phone,
  Maximize2,
} from 'lucide-react';

export interface SbsLocalSlide {
  id: string;
  image: string;
  badge: string;
  title: string;
  description: string;
}

export interface SbsTeamMember {
  id: string;
  acronym: string;
  name: string;
  role: string;
  department: string;
  entity: string;
  category: 'direction' | 'technique' | 'filiales';
  image: string | null;
  imagePosition?: string;
  initials?: string;
  phone?: string;
  bio: string;
}

export const SBS_OFFICE_SLIDES: SbsLocalSlide[] = [
  {
    id: 'hall-daf',
    image: '/media/sbs-locaux/local-06.jpeg',
    badge: 'Siège Social · Mbao',
    title: 'Hall institutionnel & Service Administratif et Financier (DAF)',
    description:
      'Accueil officiel de Stein Bauer Sénégal Group (Mbao Ville Neuve, Villa S/04), consignes QHSE affichées et accès direct au Service Administratif et Financier.',
  },
  {
    id: 'direction-operations',
    image: '/media/sbs-locaux/local-05.jpeg',
    badge: 'Coordination & Études',
    title: 'Direction des opérations & cellule de pilotage technique',
    description:
      "Équipes mobilisées sur la préparation des dossiers d'appels d'offres, le suivi financier des marchés et la coordination des chantiers.",
  },
  {
    id: 'accueil-coordination',
    image: '/media/sbs-locaux/local-01.jpeg',
    badge: 'Pôle Administratif',
    title: 'Espace accueil, réception des dossiers & secrétariat technique',
    description:
      "Réception quotidienne des cahiers d'offres clients, gestion du courrier officiel et suivi administratif des maîtres d'ouvrage.",
  },
  {
    id: 'open-space-administratif',
    image: '/media/sbs-locaux/local-04.jpeg',
    badge: 'Gestion Documentaire',
    title: 'Circuit de validation & transmission des pièces techniques',
    description:
      'Traitement structuré des attachements, situations de travaux, dossiers bancaires et pièces de marchés publics et privés.',
  },
  {
    id: 'bureau-methodes',
    image: '/media/sbs-locaux/local-03.jpeg',
    badge: 'Bureau des Méthodes',
    title: 'Cellule chiffrage Excel, Word, PDF & planification MS Project',
    description:
      "Analyse des cahiers des charges clients, études de prix DQE/BPU et élaboration des plannings d'exécution sous MS Project.",
  },
];

export const SBS_TEAM_MEMBERS: SbsTeamMember[] = [
  {
    id: 'dg',
    acronym: 'DG',
    name: 'M. Magatte NIANG',
    role: 'Directeur Général',
    department: 'Direction Générale',
    entity: 'SB-S GROUP',
    category: 'direction',
    image: '/media/sbs-equipe/magatte-niang-dg.jpg',
    imagePosition: '50% 18%',
    initials: 'MN',
    bio: "Définit la vision stratégique, valide les engagements majeurs de contractant général et représente la société auprès des maîtres d'ouvrage.",
  },
  {
    id: 'dga',
    acronym: 'DGA',
    name: 'Mme Coumba SY',
    role: 'Directrice Générale Adjointe',
    department: 'Direction Générale Adjointe',
    entity: 'SB-S GROUP',
    category: 'direction',
    image: '/media/sbs-equipe/coumba-sy-dga.jpeg',
    imagePosition: '50% 42%',
    bio: 'Supervise la coordination transversale des directions opérationnelles, la gouvernance interne et le suivi stratégique des marchés.',
  },
  {
    id: 'daf',
    acronym: 'DAF',
    name: 'Mme Oumy DIOP',
    role: 'Responsable Service Administratif et Financier',
    department: 'Direction Administrative & Financière',
    entity: 'SB-S GROUP',
    category: 'direction',
    image: '/media/sbs-equipe/oumy-diop-daf.jpeg',
    imagePosition: '50% 28%',
    phone: '+221 77 203 84 38',
    bio: "Pilote la gestion financière, la comptabilité SYSCOHADA, la trésorerie chantiers, la conformité fiscale et l'administration générale.",
  },
  {
    id: 'bm-com',
    acronym: 'BM & COM',
    name: 'Mme Mareme DIOP',
    role: 'Responsable Bureau des Méthodes & Service Commercial',
    department: 'Études, Chiffrage & Commercial',
    entity: 'SB-S GROUP',
    category: 'technique',
    image: '/media/sbs-equipe/mreme-diop-methodes-commercial.jpeg',
    imagePosition: '50% 26%',
    bio: "Analyse les cahiers d'offres clients (Excel, Word, PDF, MS Project), coordonne le chiffrage DQE/BPU et assure la relation commerciale.",
  },
  {
    id: 'dt-ct',
    acronym: 'DT / CT',
    name: 'Direction Technique — Conducteur des Travaux',
    role: 'Responsable Conducteur des Travaux',
    department: 'Direction Technique & Exécution',
    entity: 'SB-S GROUP',
    category: 'technique',
    image: '/media/sbs-equipe/conducteur-travaux.jpeg',
    imagePosition: '48% 34%',
    bio: "Dirige l'exécution sur le terrain, les cadences de bétonnage, la conformité aux plans d'exécution et le respect strict des délais.",
  },
  {
    id: 'qhse',
    acronym: 'QHSE',
    name: 'Direction QHSE',
    role: 'Responsable Qualité, Hygiène, Sécurité & Environnement',
    department: 'Prévention & Contrôle Qualité',
    entity: 'SB-S GROUP',
    category: 'technique',
    image: '/media/sbs-equipe/responsable-qhse.jpeg',
    imagePosition: '50% 24%',
    bio: "Garantit la politique Zéro Accident, l'application des protocoles de sécurité sur sites miniers et industriels et les audits qualité.",
  },
  {
    id: 'encadrement-terrain',
    acronym: 'CHANTIER',
    name: 'Encadrement Technique Terrain',
    role: 'Supervision & Exécution Chantiers',
    department: 'Opérations Terrain',
    entity: 'SB-S GROUP',
    category: 'technique',
    image: '/media/sbs-equipe/equipe-08.jpeg',
    imagePosition: '50% 34%',
    bio: "Assure la présence permanente sur site, le contrôle qualité des ouvrages en cours et la coordination des équipes d'exécution.",
  },
  {
    id: 'sbs-industrie-resp',
    acronym: 'INDUSTRIE',
    name: 'Mme Salimata SOW',
    role: 'Responsable SB-S Industrie',
    department: 'Production BPE, Briques & Pavés',
    entity: 'SB-S INDUSTRIES',
    category: 'filiales',
    image: '/media/sbs-equipe/salimata-sow-sbs-industrie.jpeg',
    imagePosition: '50% 40%',
    phone: '+221 77 566 48 06',
    bio: 'Pilote la centrale à béton TeknoMac 60 m³/h et les lignes industrielles de production de briques, hourdis, bordures et pavés.',
  },
  {
    id: 'sbs-logistik-resp',
    acronym: 'LOGISTIK',
    name: 'Mme Rokhaya KANE',
    role: 'Responsable SB-S Logistik',
    department: 'Flotte Lourde, Engins & Matériaux',
    entity: 'SB-S LOGISTIK',
    category: 'filiales',
    image: '/media/sbs-equipe/rokhaya-kane-sbs-logistik.jpeg',
    imagePosition: '52% 28%',
    phone: '+221 77 858 61 05',
    bio: 'Gère la mobilisation des grues 50T, camions pompes 36m, toupies, bennes, matériels de chantier et équipements EPI.',
  },
];

interface SbsLocauxAndTeamShowcaseProps {
  showLocaux?: boolean;
  showTeam?: boolean;
  defaultCategory?: 'all' | 'direction' | 'technique' | 'filiales';
  onOpenLightbox?: (
    images: { url: string; caption?: string }[],
    index: number,
    title: string
  ) => void;
}

export default function SbsLocauxAndTeamShowcase({
  showLocaux = true,
  showTeam = true,
  defaultCategory = 'all',
  onOpenLightbox,
}: SbsLocauxAndTeamShowcaseProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<
    'all' | 'direction' | 'technique' | 'filiales'
  >(defaultCategory);

  useEffect(() => {
    if (!showLocaux || paused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SBS_OFFICE_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [showLocaux, paused]);

  const filteredMembers =
    activeCategory === 'all'
      ? SBS_TEAM_MEMBERS
      : SBS_TEAM_MEMBERS.filter((m) => m.category === activeCategory);

  const openLocauxLightbox = (idx: number) => {
    if (!onOpenLightbox) return;
    onOpenLightbox(
      SBS_OFFICE_SLIDES.map((s) => ({ url: s.image, caption: `${s.badge} — ${s.title}` })),
      idx,
      'Intérieur des locaux SB-S GROUP (Mbao)'
    );
  };

  const openTeamLightbox = (member: SbsTeamMember) => {
    if (!onOpenLightbox || !member.image) return;
    const withImages = SBS_TEAM_MEMBERS.filter((m) => Boolean(m.image));
    const idx = withImages.findIndex((m) => m.id === member.id);
    onOpenLightbox(
      withImages.map((m) => ({
        url: m.image as string,
        caption: `${m.name} — ${m.role} (${m.entity})`,
      })),
      Math.max(0, idx),
      'Personnel SB-S GROUP, SB-S INDUSTRIES & SB-S LOGISTIK'
    );
  };

  return (
    <div className="space-y-14">
      {/* 1. CARROUSEL DEFILANT DES LOCAUX SB-S GROUP */}
      {showLocaux && (
        <section className="max-w-editorial mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-neutral-200 dark:border-brand-700">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400 mb-2">
                <Building2 className="w-4 h-4" />
                <span>Siège Social · Mbao Ville Neuve, Villa S/04</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-title font-bold text-neutral-900 dark:text-white">
                À l&apos;intérieur des locaux de SB-S GROUP
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1.5 leading-relaxed">
                Immersion au cœur de nos bureaux opérationnels : Service Administratif et Financier (DAF), Bureau des Méthodes (Excel, Word, PDF, MS Project) et pôle de coordination.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setActiveSlide(
                    (prev) => (prev - 1 + SBS_OFFICE_SLIDES.length) % SBS_OFFICE_SLIDES.length
                  )
                }
                aria-label="Slide précédent"
                className="w-10 h-10 rounded-xl border border-neutral-200 dark:border-brand-700 bg-neutral-50 dark:bg-brand-800 text-neutral-800 dark:text-white hover:bg-brand-900 hover:text-white transition flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-brand-800 text-xs font-mono font-bold text-neutral-800 dark:text-neutral-200 tabular-nums">
                {activeSlide + 1} / {SBS_OFFICE_SLIDES.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setActiveSlide((prev) => (prev + 1) % SBS_OFFICE_SLIDES.length)
                }
                aria-label="Slide suivant"
                className="w-10 h-10 rounded-xl border border-neutral-200 dark:border-brand-700 bg-neutral-50 dark:bg-brand-800 text-neutral-800 dark:text-white hover:bg-brand-900 hover:text-white transition flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-brand-700 bg-brand-950 shadow-lg"
          >
            <div className="relative aspect-[16/9] max-h-[520px] w-full overflow-hidden">
              {SBS_OFFICE_SLIDES.map((slide, idx) => (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                    idx === activeSlide
                      ? 'opacity-100 z-10'
                      : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.image}
                    alt={slide.title}
                    loading="lazy"
                    decoding="async"
                    onClick={() => openLocauxLightbox(idx)}
                    className={`w-full h-full object-cover ${onOpenLightbox ? 'cursor-zoom-in' : ''}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/95 via-brand-950/35 to-transparent pointer-events-none" />
                  <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8 text-white">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <span className="inline-block px-3 py-1 rounded-full bg-accent-500/90 text-[11px] font-bold tracking-wide mb-2">
                          {slide.badge}
                        </span>
                        <h3 className="font-title text-lg sm:text-2xl font-bold leading-snug max-w-3xl">
                          {slide.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-neutral-200 mt-1.5 max-w-2xl leading-relaxed">
                          {slide.description}
                        </p>
                      </div>
                      {onOpenLightbox && (
                        <button
                          type="button"
                          onClick={() => openLocauxLightbox(idx)}
                          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-xs font-semibold text-white shrink-0 transition"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Agrandir</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="h-1 bg-brand-900 w-full overflow-hidden">
              <div
                className="h-full bg-accent-500 transition-all duration-300"
                style={{
                  width: `${Math.round(((activeSlide + 1) / SBS_OFFICE_SLIDES.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
            {SBS_OFFICE_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className={`group text-left rounded-xl overflow-hidden border-2 transition bg-white dark:bg-brand-800 ${
                  idx === activeSlide
                    ? 'border-accent-500 ring-2 ring-accent-500/25'
                    : 'border-neutral-200 dark:border-brand-700 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="h-20 overflow-hidden bg-neutral-200 dark:bg-brand-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.image}
                    alt={slide.badge}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-2">
                  <span className="text-[11px] font-bold text-neutral-900 dark:text-white block truncate">
                    {slide.badge}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 2. PERSONNEL & GOUVERNANCE SB-S GROUP, SB-S INDUSTRIES & SB-S LOGISTIK */}
      {showTeam && (
        <section className="max-w-editorial mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-neutral-200 dark:border-brand-700">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400 mb-2">
                <Users className="w-4 h-4" />
                <span>Organisation & Capital Humain</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-title font-bold text-neutral-900 dark:text-white">
                Personnel de SB-S GROUP, SB-S INDUSTRIES & SB-S LOGISTIK
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1.5 leading-relaxed">
                Une gouvernance structurée (DG, DGA, DAF, Bureau des Méthodes & Commercial, Direction Technique, QHSE) et des responsables dédiés pour les pôles industriels et logistiques.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: `Toute l'équipe (${SBS_TEAM_MEMBERS.length})` },
                { key: 'direction', label: 'Direction & DAF' },
                { key: 'technique', label: 'Méthodes, Travaux & QHSE' },
                { key: 'filiales', label: 'SB-S Industrie & Logistik' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() =>
                    setActiveCategory(tab.key as 'all' | 'direction' | 'technique' | 'filiales')
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeCategory === tab.key
                      ? 'bg-brand-900 dark:bg-accent-500 text-white shadow-sm'
                      : 'bg-neutral-100 dark:bg-brand-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-brand-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMembers.map((member) => (
              <article
                key={member.id}
                className="group bg-white dark:bg-brand-800/70 rounded-2xl border border-neutral-200 dark:border-brand-700 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/4.3] w-full bg-neutral-100 dark:bg-brand-900 relative overflow-hidden">
                    {member.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={member.image}
                        alt={`${member.name} — ${member.role}`}
                        loading="lazy"
                        decoding="async"
                        onClick={() => openTeamLightbox(member)}
                        style={{ objectPosition: member.imagePosition || '50% 25%' }}
                        className={`w-full h-full object-cover group-hover:scale-105 transition duration-500 ${
                          onOpenLightbox ? 'cursor-pointer' : ''
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-900 via-brand-800 to-accent-600 flex flex-col items-center justify-center text-white p-6 text-center">
                        <div className="w-20 h-20 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center font-title text-3xl font-extrabold mb-3">
                          {member.initials || member.acronym}
                        </div>
                        <span className="text-xs font-mono font-semibold text-neutral-200 uppercase tracking-widest">
                          {member.department}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-brand-950/75 via-brand-950/25 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-brand-900/90 backdrop-blur-sm text-white text-[11px] font-mono font-bold shadow-sm">
                        {member.acronym}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-white/95 dark:bg-brand-950/90 backdrop-blur-sm text-brand-900 dark:text-accent-400 text-[11px] font-semibold shadow-sm">
                        {member.entity}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-1.5">
                    <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-accent-600 dark:text-accent-400 block">
                      {member.department}
                    </span>
                    <h3 className="font-title text-lg font-bold text-neutral-900 dark:text-white leading-snug">
                      {member.name}
                    </h3>
                    <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                      {member.role}
                    </p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed pt-1">
                      {member.bio}
                    </p>
                  </div>
                </div>

                {member.phone ? (
                  <div className="px-5 py-3 bg-neutral-50 dark:bg-brand-900/60 border-t border-neutral-100 dark:border-brand-700 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-neutral-700 dark:text-neutral-300">
                      <Phone className="w-3.5 h-3.5 text-accent-500" />
                      {member.phone}
                    </span>
                    <a
                      href={`https://wa.me/${member.phone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      WhatsApp →
                    </a>
                  </div>
                ) : (
                  <div className="px-5 py-3 bg-neutral-50 dark:bg-brand-900/60 border-t border-neutral-100 dark:border-brand-700 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                    <span>Siège Mbao · Dakar</span>
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                      {member.entity}
                    </span>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
