import type { Metadata } from 'next';
import { PROJECTS } from '@/data/initialData';
import { SITE_URL } from '@/lib/seoEntities';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = PROJECTS.find((p) => p.slug === slug);

  if (!project) {
    return {
      title: 'Réalisation BTP · Projets Magatte NIANG Sénégal',
      description:
        'Découvrez les chantiers, infrastructures et ouvrages BTP réalisés au Sénégal par les entités de l’Écosystème Magatte NIANG.',
      alternates: { canonical: `/projets/${slug}` },
    };
  }

  const title = `${project.title} · Réalisation BTP ${project.location || 'Sénégal'}`;
  const description =
    (project.summary || '').slice(0, 160) ||
    `Projet BTP réalisé par l’Écosystème Magatte NIANG : ${project.title} (${project.location || 'Sénégal'}).`;
  const firstImg = Array.isArray(project.images) ? project.images[0] : undefined;
  const ogImage =
    (typeof firstImg === 'string' ? firstImg : firstImg?.url) ||
    '/media/magatte-niang/portrait-officiel.jpg';

  return {
    title,
    description,
    alternates: { canonical: `/projets/${slug}` },
    openGraph: {
      type: 'article',
      locale: 'fr_SN',
      url: `${SITE_URL}/projets/${slug}`,
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: project.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function ProjectDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
