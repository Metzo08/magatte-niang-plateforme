'use client';

import { useQuery } from '@tanstack/react-query';
import { productsAPI } from '@/lib/api';
import { PRODUCTS_P2M } from '@/data/initialData';

export function useProducts(params?: { category?: string; availability?: string }) {
  const getStaticProducts = () => {
    let list = PRODUCTS_P2M;
    if (params?.category) list = list.filter((p: any) => p.category === params.category);
    if (params?.availability) list = list.filter((p: any) => p.availability === params.availability);
    return list;
  };
  const fallback = getStaticProducts();

  const { data, isPending, isError, error } = useQuery({
    queryKey: ['products', params?.category ?? null, params?.availability ?? null],
    queryFn: () => productsAPI.getAll(params),
    staleTime: 0,
    refetchOnMount: 'always',
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: true,
  });

  // N'utiliser le fallback statique qu'en cas d'erreur réseau/API :
  // si l'API renvoie [] (produits supprimés par l'admin), on respecte [].
  const products = data !== undefined ? data : isError ? fallback : [];

  return {
    products,
    loading: isPending && !isError && data === undefined,
    error: isError ? (error as Error).message : null,
  };
}

export function useProduct(id: string | null) {
  const staticProduct = id ? PRODUCTS_P2M.find((p: any) => p.id === id) || null : null;

  const { data, isPending, isError, error } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productsAPI.getById(id as string),
    enabled: !!id,
    staleTime: 0,
    refetchOnMount: 'always',
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: true,
  });

  const product = data !== undefined ? data : isError ? staticProduct : null;

  return {
    product,
    loading: id ? isPending && !isError && data === undefined : false,
    error: isError && !product ? (error as Error).message : null,
  };
}
