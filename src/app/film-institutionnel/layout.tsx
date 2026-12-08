import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Film Institutionnel · Écosystème Industriel & BTP Magatte NIANG Sénégal',
  description:
    'Découvrez en vidéo la vision, les infrastructures industrielles et la synergie des 7 entités du groupe Magatte NIANG au service du développement du BTP au Sénégal et en Afrique de l’Ouest.',
  keywords: [
    'film institutionnel Magatte NIANG',
    'vidéo SB-S Group Dakar',
    'écosystème BTP Sénégal vidéo',
  ],
  alternates: { canonical: '/film-institutionnel' },
  openGraph: {
    title: 'Film Institutionnel · Écosystème Magatte NIANG',
    description:
      'Présentation vidéo des 7 entités BTP : SB-S Group, SB-S Industries, SB-S Logistik, SB-S Labo, SERMA BTP, P2M et PGT.',
    url: 'https://www.magatteniang-expert.sn/film-institutionnel',
  },
};

export default function FilmInstitutionnelLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
