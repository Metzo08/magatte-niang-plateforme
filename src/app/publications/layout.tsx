import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Publications Techniques, Articles & Veille BTP au Sénégal',
  description:
    'Articles de fond, analyses techniques, normes Eurocodes/LNR-BTP et retours d’expérience sur la construction, la géotechnique, le béton et les infrastructures au Sénégal par Magatte NIANG.',
  keywords: [
    'publications BTP Sénégal',
    'articles génie civil Dakar',
    'normes Eurocodes Sénégal',
    'LNR-BTP géotechnique',
    'Magatte NIANG articles BTP',
  ],
  alternates: { canonical: '/publications' },
  openGraph: {
    title: 'Publications & Veille Technique BTP · Magatte NIANG',
    description:
      'Retours d’expérience et guides techniques sur le BTP, la géotechnique et l’industrie au Sénégal.',
    url: 'https://www.magatteniang-expert.sn/publications',
  },
};

export default function PublicationsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
