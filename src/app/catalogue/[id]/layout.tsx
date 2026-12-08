import type { Metadata } from 'next';
import { PRODUCTS_P2M } from '@/data/initialData';
import { SITE_URL } from '@/lib/seoEntities';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = PRODUCTS_P2M.find((p) => p.id === id);

  if (!product) {
    return {
      title: 'Fiche Produit P2M Showroom · Carrelage, Sanitaire & Finitions Dakar',
      description:
        'Consultez les caractéristiques techniques, dimensions et tarifs en FCFA de nos produits disponibles chez P2M Showroom à Dakar.',
      alternates: { canonical: `/catalogue/${id}` },
    };
  }

  const title = `${product.name} (${product.ref}) · P2M Showroom Dakar`;
  const description = `${product.name} — ${product.category}${product.dimensions ? ` · ${product.dimensions}` : ''}. Disponible chez P2M Showroom Dakar (Écosystème Magatte NIANG).`;
  const ogImage =
    (Array.isArray(product.images) && product.images[0]) || '/p2m-blocks/bloc-carrelage.jpg';

  return {
    title,
    description,
    alternates: { canonical: `/catalogue/${id}` },
    openGraph: {
      type: 'website',
      locale: 'fr_SN',
      url: `${SITE_URL}/catalogue/${id}`,
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: product.name }],
    },
  };
}

export default function CatalogueDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
