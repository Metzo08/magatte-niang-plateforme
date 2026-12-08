import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profil Utilisateur',
  description: 'Espace compte personnel sur la plateforme Magatte NIANG Expert.',
  robots: { index: false, follow: false },
};

export default function ProfilLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
