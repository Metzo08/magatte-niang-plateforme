import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Médiathèque Chantiers, Usine Mbao, Parc Engins & Showroom P2M',
  description:
    'Explorez en photos et vidéos les chantiers de SB-S Group, l’usine de préfabrication SB-S Industries à Mbao, la flotte d’engins SB-S Logistik, le laboratoire SB-S Labo et le showroom P2M à Dakar.',
  keywords: [
    'médiathèque BTP Dakar',
    'photos chantiers Sénégal',
    'usine agglos Mbao photos',
    'parc engins SB-S Logistik',
    'showroom carrelage P2M Dakar',
  ],
  alternates: { canonical: '/mediatheque' },
  openGraph: {
    title: 'Médiathèque Officielle · Écosystème BTP Magatte NIANG',
    description:
      'Galeries photos et vidéos terrain des 7 entités de l’Écosystème Magatte NIANG au Sénégal.',
    url: 'https://www.magatteniang-expert.sn/mediatheque',
  },
};

export default function MediathequeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
