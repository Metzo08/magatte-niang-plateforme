import type { Metadata } from 'next';
import { GedPortalWorkspace } from '@/components/ged/GedPortalWorkspace';

export const metadata: Metadata = {
  title: 'GED Écosystème Magatte Niang · 7 Entités',
  description:
    'Portail documentaire mutualisé pour les 7 entités de l’écosystème Magatte Niang.',
  manifest: '/ged-manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'GED Magatte',
    statusBarStyle: 'black-translucent',
  },
};

export default function GedPage() {
  return <GedPortalWorkspace />;
}
