import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Expertises BTP, Génie Civil, Ingénierie BIM & Contrôle Qualité au Sénégal',
  description:
    'Maîtrise complète de la chaîne BTP par l’Écosystème Magatte NIANG : études géotechniques C2/A3 (SB-S Labo), ingénierie 3D/BIM (SERMA BTP), construction clé en main (SB-S Group), préfabrication BPE (SB-S Industries), engins (SB-S Logistik), showroom (P2M) et sourcing (PGT).',
  keywords: [
    'expertises BTP Sénégal',
    'ingénierie génie civil Dakar',
    'chaîne de valeur BTP Sénégal',
    'Magatte NIANG expert BTP',
    'construction industrielle Dakar',
  ],
  alternates: { canonical: '/expertises' },
  openGraph: {
    title: 'Expertises BTP & Génie Civil au Sénégal · Magatte NIANG',
    description:
      '7 pôles d’expertises intégrés : géotechnique, BIM 3D, construction, BPE, engins lourds, finitions et sourcing international.',
    url: 'https://www.magatteniang-expert.sn/expertises',
  },
};

export default function ExpertisesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
