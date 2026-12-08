import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Assistant Virtuel BTP · Orientation Entités, Devis & Matériaux Sénégal',
  description:
    'Posez vos questions à l’assistant intelligent de l’Écosystème Magatte NIANG : estimation de briques, béton BPE, location d’engins, études de sol, carrelage P2M et orientation vers le bon interlocuteur.',
  alternates: { canonical: '/assistant' },
  openGraph: {
    title: 'Assistant Virtuel BTP · Magatte NIANG Expert',
    description:
      'Conseil instantané sur nos 7 entités BTP au Sénégal : matériaux, engins, laboratoire, études et showroom.',
    url: 'https://www.magatteniang-expert.sn/assistant',
  },
};

export default function AssistantLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
