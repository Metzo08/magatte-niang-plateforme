import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gouvernance, QHSE & Conformité · Écosystème Magatte NIANG',
  description:
    'Charte de gouvernance, politique Qualité-Hygiène-Sécurité-Environnement (QHSE) et engagements d’éthique des 7 entités de l’Écosystème Magatte NIANG.',
  alternates: { canonical: '/legal/gouvernance' },
};

export default function GouvernanceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
