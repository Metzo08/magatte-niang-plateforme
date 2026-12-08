import type { Metadata } from 'next';
import { ENTITIES } from '@/data/initialData';
import { ENTITY_SEO_PROFILES, SITE_URL } from '@/lib/seoEntities';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const profile = ENTITY_SEO_PROFILES[id];
  const entity = ENTITIES.find((e) => e.id === id);

  if (!profile && !entity) {
    return {
      title: 'Entité de l’Écosystème BTP',
      description:
        'Découvrez les 7 entités complémentaires de l’Écosystème Magatte NIANG au Sénégal.',
      alternates: { canonical: `/entites/${id}` },
    };
  }

  const title = profile?.title || `${entity?.name} · Écosystème BTP Magatte NIANG Sénégal`;
  const description =
    profile?.description ||
    entity?.description ||
    'Entité spécialisée de l’Écosystème Industriel et BTP Magatte NIANG au Sénégal.';
  const ogImage = profile?.ogImage || '/media/magatte-niang/portrait-officiel.jpg';
  const url = `${SITE_URL}/entites/${id}`;

  return {
    title,
    description,
    keywords: profile?.keywords,
    alternates: {
      canonical: `/entites/${id}`,
    },
    openGraph: {
      type: 'website',
      locale: 'fr_SN',
      url,
      siteName: 'Magatte NIANG Expert · BTP Sénégal',
      title,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function EntityDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
