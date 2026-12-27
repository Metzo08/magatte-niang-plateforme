import type { Metadata } from 'next';
import { GedPortalWorkspace } from '@/components/ged/GedPortalWorkspace';

export const metadata: Metadata = {
  title: 'GED Écosystème Magatte Niang · 5 To (7 Entités)',
  description:
    'Portail documentaire mutualisé de 5 To (Hetzner BX21) pour les 7 entités de l’écosystème Magatte Niang.',
};

export default function GedPage() {
  return <GedPortalWorkspace />;
}
