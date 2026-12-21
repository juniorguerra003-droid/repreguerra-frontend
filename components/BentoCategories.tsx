/**
 * components/BentoCategories.tsx
 *
 * Bento grid de categorías principales + tarjeta "Sede Central".
 * Server Component. Las categorías se ordenan por cantidad de productos y
 * cada tarjeta usa la foto de un producto real de esa categoría.
 */

import Link from 'next/link';
import { ArrowUpRight, Boxes, Clock, MapPin, Award } from 'lucide-react';
import { siteConfig, getYearsOfExperience } from '@/lib/constants';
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

function Tile({ tile, size }: { tile: CategoryTile; size: 'lg' | 'sm' }) {
  const isLarge = size === 'lg';
  return (
    <Link
      href={`/catalogo?categoria=${tile.id}`}
      className={`bento-card bento-card-hover group relative flex flex-col overflow-hidden p-6 ${
        isLarge ? 'min-h-[300px] lg:col-span-6' : 'min-h-[270px] lg:col-span-3'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className={`font-extrabold leading-snug tracking-tight text-slate-950 ${isLarge ? 'text-xl' : 'text-base'}`}>
          {tile.nombre}
        </h3>
        <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
          {tile.count} {tile.count === 1 ? 'producto' : 'productos'}
        </span>
      </div>

      <div className="relative mt-4 flex flex-1 items-end justify-center">
        {tile.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tile.image}
            alt={tile.nombre}
            loading="lazy"
            className={`w-auto max-w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105 ${
              isLarge ? 'max-h-48' : 'max-h-36'
            }`}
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
  );
}

const SEDE_SPAN: Record<number, string> = {
  0: 'lg:col-span-12',
  1: 'lg:col-span-9',
  2: 'lg:col-span-6',
};

export default function BentoCategories({ categorias, productos }: BentoCategoriesProps) {
  const tiles = buildTiles(categorias, productos);
  const large = tiles.slice(0, 2);
  const small = tiles.slice(2, 4);
  const years = getYearsOfExperience();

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
        {large.map((t) => (
          <Tile key={t.id} tile={t} size="lg" />
        ))}
        {small.map((t) => (
          <Tile key={t.id} tile={t} size="sm" />
        ))}

        {/* Sede central */}
        <article
          className={`bento-card relative grid overflow-hidden sm:col-span-2 md:grid-cols-[1.1fr_1fr] ${SEDE_SPAN[small.length] ?? 'lg:col-span-6'}`}
        >
          <div className="flex flex-col p-6">
            <h3 className="text-xl font-extrabold tracking-tight text-slate-950">Sede Central</h3>
            <p className="mt-1 flex items-start gap-2 text-sm font-semibold text-slate-600">
              <MapPin size={15} className="mt-0.5 shrink-0 text-blue-600" />
              {siteConfig.addressShort}
            </p>

            <ul className="mt-5 space-y-2 text-[13px]">
              {siteConfig.hours.map((h) => (
                <li key={h.days} className="flex items-center gap-2 text-slate-600">
                  <Clock size={14} className="shrink-0 text-slate-400" />
                  <span className="font-semibold text-slate-800">{h.days}:</span> {h.time}
                </li>
              ))}
            </ul>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                <Award size={13} /> {years}+ Años de Trayectoria
              </span>
              <Link href="/contacto" className="text-xs font-bold text-slate-500 underline-offset-4 transition hover:text-blue-600 hover:underline">
                Cómo llegar
              </Link>
            </div>
          </div>

          <div className="relative z-0 min-h-[200px] md:min-h-full">
            <iframe
              src={siteConfig.mapsUrl}
              title="Ubicación de Representaciones Guerra"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 h-full w-full border-0 grayscale transition duration-700 hover:grayscale-0"
            />
            <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-10 bg-gradient-to-r from-white to-transparent md:block" />
          </div>
        </article>
      </div>
    </section>
  );
}
