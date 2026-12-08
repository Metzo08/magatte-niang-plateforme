import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sourcing International Dubaï–Dakar & Approvisionnement BTP · PGT',
  description:
    'Service de sourcing international et centrale d’achat BTP entre Dubaï et Dakar par PGT : importation directe d’équipements, matériaux de finition, pièces techniques et transit maritime vers le Sénégal et l’UEMOA.',
  keywords: [
    'sourcing international Dubaï Dakar',
    'PGT Sénégal',
    'importation matériaux BTP Dakar',
    'centrale d’achat chantier Afrique de l’Ouest',
    'transit maritime Dubaï Sénégal',
  ],
  alternates: { canonical: '/services/sourcing' },
  openGraph: {
    title: 'Sourcing International Dubaï–Dakar · PGT (Écosystème Magatte NIANG)',
    description:
      'Approvisionnement direct usine, contrôle qualité et transit maritime Dubaï–Dakar pour vos projets BTP.',
    url: 'https://www.magatteniang-expert.sn/services/sourcing',
  },
};

export default function SourcingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
