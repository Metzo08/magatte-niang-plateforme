export interface EntitySeoProfile {
  id: string;
  title: string;
  description: string;
  keywords: string[];
  ogImage: string;
  serviceType: string;
}

export const SITE_URL = 'https://www.magatteniang-expert.sn';

export const ENTITY_SEO_PROFILES: Record<string, EntitySeoProfile> = {
  'sbs-group': {
    id: 'sbs-group',
    title: 'SB-S GROUP (Stein Bauer Sénégal) · Construction, Bâtiment & Génie Civil Clé en Main à Dakar',
    description:
      'Entreprise générale de construction au Sénégal (Mbao, Dakar) : bâtiment gros œuvre et second œuvre (carrelage, faux plafond, menuiserie, plomberie), travaux publics, constructions métalliques, ouvrages d’art, hydraulique, assainissement et énergie.',
    keywords: [
      'SB-S GROUP',
      'Stein Bauer Sénégal Group',
      'entreprise construction Dakar',
      'entreprise BTP Sénégal',
      'génie civil Sénégal',
      'travaux publics Dakar',
      'construction bâtiment clé en main Sénégal',
      'charpente métallique Dakar',
      'ouvrages d’art Sénégal',
      'hydraulique et assainissement Dakar',
      'carrelage faux plafond menuiserie plomberie Dakar',
      'Mbao Dakar BTP',
    ],
    ogImage: '/images/sbs-group.jpg',
    serviceType: 'Entreprise générale de construction, bâtiment et génie civil clé en main',
  },
  'sbs-industries': {
    id: 'sbs-industries',
    title: 'SB-S INDUSTRIES · Usine Briques, Agglos, Pavés, Hourdis & Béton Prêt à l’Emploi (BPE) Mbao Dakar',
    description:
      'Usine de préfabrication béton et centrale BPE 60 m³/h à Mbao (Dakar) : fabrication et vente d’agglos creux et pleins calibrés, hourdis, pavés autobloquants, bordures de trottoir et béton prêt à l’emploi certifié au Sénégal.',
    keywords: [
      'SB-S Industries',
      'briques Dakar',
      'agglos creux Mbao',
      'agglos pleins Dakar',
      'pavés autobloquants Sénégal',
      'hourdis béton Dakar',
      'béton prêt à l’emploi Dakar',
      'centrale à béton Mbao',
      'préfabrication béton Sénégal',
      'prix brique Dakar',
      'vente matériaux construction Mbao',
    ],
    ogImage: '/images/sbs-industries.png',
    serviceType: 'Fabrication de béton prêt à l’emploi (BPE), agglos, hourdis, bordures et pavés',
  },
  'sbs-logistik': {
    id: 'sbs-logistik',
    title: 'SB-S LOGISTIK · Location d’Engins BTP, Grues 35T–80T, Pompes à Béton & Toupies au Sénégal',
    description:
      'Location d’engins lourds et logistique de chantier à Dakar et au Sénégal : grues mobiles 35T à 80T, camions pompes à béton 36m, camions toupies malaxeurs, camions bennes, porte-chars et transport convoi exceptionnel.',
    keywords: [
      'SB-S Logistik',
      'location engins BTP Dakar',
      'location grue mobile Sénégal',
      'camion pompe à béton Dakar',
      'camion toupie malaxeur Sénégal',
      'location pelle mécanique Dakar',
      'porte-char convoi exceptionnel Sénégal',
      'transport matériaux chantier Dakar',
      'logistique BTP Mbao',
    ],
    ogImage: '/images/sbs-logistik.png',
    serviceType: 'Location d’engins de chantier, grues, pompes à béton et transport lourd',
  },
  'sbs-labo': {
    id: 'sbs-labo',
    title: 'SB-S LABO · Laboratoire Géotechnique & Essais Matériaux Agréé LNR-BTP (C2 & A3) au Sénégal',
    description:
      'Laboratoire géotechnique et contrôle qualité BTP agréé LNR-BTP (catégories C2 et A3) à Dakar : études de sol, sondages pénétrométriques, essais d’écrasement éprouvettes béton, granulats et PV certifiés délivrés sous 24h.',
    keywords: [
      'SB-S Labo',
      'laboratoire géotechnique Sénégal',
      'étude de sol Dakar',
      'agrément LNR-BTP C2 A3',
      'écrasement éprouvettes béton Dakar',
      'essai compression béton Sénégal',
      'contrôle qualité chantier BTP',
      'sondage géotechnique Sénégal',
      'PV béton 24h Dakar',
    ],
    ogImage: '/images/sbs-labo.jpg',
    serviceType: 'Études géotechniques de sol (C2) et essais matériaux/béton (A3) agréés LNR-BTP',
  },
  'serma-btp': {
    id: 'serma-btp',
    title: 'SERMA BTP · Bureau d’Études Techniques, Ingénierie Structurelle & Modélisation 3D/BIM Sénégal',
    description:
      'Bureau d’études techniques et ingénierie BTP à Dakar : études de structures béton armé et charpente métallique, notes de calcul Eurocodes et BAEL, modélisation 3D/BIM, plans d’exécution et maîtrise d’œuvre.',
    keywords: [
      'SERMA BTP',
      'bureau d’études techniques Dakar',
      'ingénierie structurelle Sénégal',
      'modélisation BIM 3D Dakar',
      'calcul structure béton armé Sénégal',
      'plans charpente métallique Dakar',
      'maîtrise d’œuvre BTP Sénégal',
      'Eurocodes BAEL Dakar',
    ],
    ogImage: '/images/serma-btp.jpg',
    serviceType: 'Bureau d’études techniques BTP, ingénierie structurelle et modélisation BIM 3D',
  },
  p2m: {
    id: 'p2m',
    title: 'P2M Showroom · Carrelage Grand Format, Sanitaire, Robinetterie, Faïence & Divers à Dakar',
    description:
      'Showroom matériaux de finition et second œuvre à Dakar : carrelage porcelaine et grès cérame (30×30 à 80×240), sanitaire (WC, lavabos, vasques, baignoires), robinetterie, colonnes de douche, faïence 3D, mosaïque piscine et articles divers.',
    keywords: [
      'P2M Showroom Dakar',
      'carrelage Dakar',
      'carreaux grès cérame Sénégal',
      'carrelage grand format 60x120 Dakar',
      'sanitaire salle de bain Dakar',
      'robinetterie colonne de douche Sénégal',
      'faïence murale 3D Dakar',
      'mosaïque piscine Sénégal',
      'matériaux second œuvre Dakar',
      'articles divers showroom P2M',
    ],
    ogImage: '/p2m-blocks/bloc-carrelage.jpg',
    serviceType: 'Showroom carrelage, sanitaire, robinetterie, faïence, mosaïque et finitions',
  },
  pgt: {
    id: 'pgt',
    title: 'PGT (Dubaï · Dakar) · Sourcing International, Centrale d’Achat & Import-Export BTP Afrique de l’Ouest',
    description:
      'Plateforme de sourcing international entre Dubaï (Émirats Arabes Unis) et Dakar : achat direct usine d’équipements BTP, matériaux de finition, engins, transit maritime et approvisionnement sécurisé de projets au Sénégal et en UEMOA.',
    keywords: [
      'PGT Dubaï Dakar',
      'sourcing international Sénégal',
      'import matériaux construction Dubaï Dakar',
      'centrale d’achat BTP Afrique de l’Ouest',
      'transit maritime Dubaï Sénégal',
      'approvisionnement chantier UEMOA',
      'importation équipements industriels Dakar',
    ],
    ogImage: '/images/pgt.jpg',
    serviceType: 'Sourcing international Dubaï-Dakar, centrale d’achat BTP et import-export',
  },
};
