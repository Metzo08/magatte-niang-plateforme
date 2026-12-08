import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Politique de Confidentialité & Protection des Données (CDP Sénégal)',
  description:
    'Engagement de confidentialité et conformité à la loi sénégalaise CDP n° 2008-12 sur la protection des données personnelles sur la plateforme Magatte NIANG Expert.',
  alternates: { canonical: '/legal/confidentialite' },
};

export default function ConfidentialiteLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
