import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mon Panier & Demande de Devis',
  description: 'Récapitulatif de vos matériaux et équipements sélectionnés pour demande de devis.',
  robots: { index: false, follow: false },
};

export default function PanierLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
