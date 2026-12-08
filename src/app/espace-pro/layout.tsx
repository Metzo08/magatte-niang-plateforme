import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Espace Professionnel B2B · Portail Partenaires & Commandes Chantier',
  description:
    'Accès dédié aux entreprises BTP, promoteurs, architectes et maîtres d’ouvrage : gestion de commandes, devis multi-entités et suivi de livraisons au sein de l’Écosystème Magatte NIANG.',
  alternates: { canonical: '/espace-pro' },
  openGraph: {
    title: 'Espace Pro B2B · Écosystème Magatte NIANG',
    description:
      'Portail B2B pour professionnels du bâtiment et des travaux publics au Sénégal.',
    url: 'https://www.magatteniang-expert.sn/espace-pro',
  },
};

export default function EspaceProLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
