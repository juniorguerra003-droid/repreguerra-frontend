/**
 * components/BentoCategories.tsx
 *
 * Grilla de categorías principales (Server Component).
 * Las categorías activas con productos se ordenan por cantidad y muestran
 * una foto real de su inventario en columnas equilibradas.
 */

import Link from 'next/link';
import { ArrowUpRight, Boxes } from 'lucide-react';
import type { Categoria, Producto } from '@/types/store';

interface BentoCategoriesProps {
  categorias: Categoria[];
  productos: Producto[];
}

interface CategoryTile {
  id: string;
  nombre: string;
  count: number;
  image: string | null;
}

function buildTiles(categorias: Categoria[], productos: Producto[]): CategoryTile[] {
  return categorias
    .map((cat) => {
      const items = productos.filter((p) => p.categoryId === cat.id);
      const cover = items.find((p) => p.imagen_url && p.stock > 0) ?? items.find((p) => p.imagen_url);
      return { id: cat.id, nombre: cat.nombre, count: items.length, image: cover?.imagen_url ?? null };
    })
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
}

const GRID_COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-3',
};

export default function BentoCategories({ categorias, productos }: BentoCategoriesProps) {
  const tiles = buildTiles(categorias, productos);
  if (tiles.length === 0) return null;

  const gridClass = GRID_COLUMNS[tiles.length] ?? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section aria-labelledby="bento-title">
      <div className="mb-5 flex items-end justify-between gap-4 px-1">
        <div>
          <p className="eyebrow">Soluciones</p>
          <h2 id="bento-title" className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
            Explora por categoría
          </h2>
        </div>
        <Link
          href="/catalogo"
          className="group hidden items-center gap-1.5 text-sm font-bold text-blue-600 transition hover:text-blue-800 sm:flex"
        >
          Ver catálogo completo
          <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className={`grid gap-4 ${gridClass}`}>
        {tiles.map((tile) => (
          <Link
            key={tile.id}
            href={`/catalogo?categoria=${tile.id}`}
            className="bento-card bento-card-hover group relative flex min-h-[290px] flex-col overflow-hidden p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-extrabold leading-snug tracking-tight text-slate-950 sm:text-xl">
                {tile.nombre}
              </h3>
              <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
                {tile.count} {tile.count === 1 ? 'producto' : 'productos'}
              </span>
            </div>

            <div className="relative mt-5 flex flex-1 items-center justify-center">
              {tile.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tile.image}
                  alt={tile.nombre}
                  loading="lazy"
                  className="max-h-48 w-auto max-w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-50 text-slate-300">
                  <Boxes size={36} />
                </span>
              )}
            </div>

            <span className="absolute bottom-5 right-5 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white opacity-0 shadow-lg transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 sm:translate-x-2">
              <ArrowUpRight size={16} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
