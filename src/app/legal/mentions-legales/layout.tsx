import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mentions Légales · Stein Bauer Sénégal Group & Écosystème Magatte NIANG',
  description:
    'Informations légales officielles, éditeur, siège social à Mbao (Dakar) et coordonnées de la plateforme Magatte NIANG Expert.',
  alternates: { canonical: '/legal/mentions-legales' },
};

export default function MentionsLegalesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
