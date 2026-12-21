import type { Metadata } from 'next';
import CatalogClient from '@/components/Catalog';
import { siteConfig } from '@/lib/constants';
import { fetchCategorias, fetchMarcas, fetchProductos } from '@/lib/api';

export const metadata: Metadata = {
  title: `${siteConfig.name} – Catálogo de Productos`,
  description:
    'Explora nuestro catálogo completo de equipos eléctricos, telecomunicaciones y seguridad. Legrand, BTicino y más.',
};

type CatalogoSearchParams = Promise<{
  categoria?: string;
  marca?: string;
  q?: string;
  ofertas?: string;
}>;

export default async function CatalogoPage({ searchParams }: { searchParams: CatalogoSearchParams }) {
  const { categoria, marca, q, ofertas } = await searchParams;

  const [productos, categorias, marcas] = await Promise.all([
    fetchProductos(),
    fetchCategorias(),
    fetchMarcas(),
  ]);

  return (
    <CatalogClient
      // Reinicia el estado interno cuando cambia la URL (p. ej. nueva búsqueda desde el Navbar)
      key={`${categoria ?? ''}|${marca ?? ''}|${q ?? ''}|${ofertas ?? ''}`}
      productos={productos}
      categorias={categorias}
      marcas={marcas}
      initialCategory={categoria}
      initialBrand={marca}
      initialQuery={q}
      initialOffersOnly={ofertas === 'true'}
    />
  );
}
