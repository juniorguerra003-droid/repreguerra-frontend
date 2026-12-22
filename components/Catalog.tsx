"use client";

/**
 * components/Catalog.tsx
 *
 * Catálogo con búsqueda en tiempo real, filtros por categoría / marca /
 * oferta / disponibilidad, ordenamiento y "cargar más".
 * El modo `embedded` (usado en /favoritos) muestra solo buscador + grilla.
 */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  PackageOpen,
  SlidersHorizontal,
  X,
  Check,
  Flame,
  ChevronDown,
  RotateCcw,
  Layers,
  Tags,
} from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import { getPrecioFinal } from '@/lib/api';
import type { Producto, Categoria, Marca } from '@/types/store';

// ─────────────────────────────────────────────
// Tipos y constantes
// ─────────────────────────────────────────────

type SortKey = 'relevancia' | 'recientes' | 'precio-asc' | 'precio-desc' | 'nombre';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'relevancia', label: 'Relevancia' },
  { value: 'recientes', label: 'Más recientes' },
  { value: 'precio-asc', label: 'Precio: menor a mayor' },
  { value: 'precio-desc', label: 'Precio: mayor a menor' },
  { value: 'nombre', label: 'Nombre (A–Z)' },
];

const PAGE_SIZE = 24;

interface CatalogClientProps {
  productos: Producto[];
  categorias: Categoria[];
  marcas: Marca[];
  initialCategory?: string;
  initialBrand?: string;
  initialQuery?: string;
  initialOffersOnly?: boolean;
  /** Oculta cabecera y sidebar (se usa dentro de otras páginas, p. ej. favoritos). */
  embedded?: boolean;
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// ─────────────────────────────────────────────
// Componente principal
// ─────────────────────────────────────────────

export default function CatalogClient({
  productos,
  categorias,
  marcas,
  initialCategory,
  initialBrand,
  initialQuery,
  initialOffersOnly,
  embedded = false,
}: CatalogClientProps) {
  const [searchTerm, setSearchTerm] = useState(initialQuery ?? '');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory && categorias.some((c) => c.id === initialCategory) ? [initialCategory] : []
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>(
    initialBrand && marcas.some((m) => m.id === initialBrand) ? [initialBrand] : []
  );
  const [onlyOffers, setOnlyOffers] = useState(initialOffersOnly ?? false);
  const [onlyStock, setOnlyStock] = useState(false);
  const [sort, setSort] = useState<SortKey>('relevancia');
  const [showFilters, setShowFilters] = useState(false);
  const [limitState, setLimitState] = useState({ key: '', n: PAGE_SIZE });

  const toggleCategory = (id: string) =>
    setSelectedCategories((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  const toggleBrand = (id: string) =>
    setSelectedBrands((prev) => (prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]));

  const clearAll = () => {
    setSearchTerm('');
    setSelectedCategories([]);
    setSelectedBrands([]);
    setOnlyOffers(false);
    setOnlyStock(false);
    setSort('relevancia');
  };

  // Conteos para el sidebar
  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    productos.forEach((p) => map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1));
    return map;
  }, [productos]);

  const brandCounts = useMemo(() => {
    const map = new Map<string, number>();
    productos.forEach((p) => p.brandId && map.set(p.brandId, (map.get(p.brandId) ?? 0) + 1));
    return map;
  }, [productos]);

  // Solo se listan marcas que tienen productos
  const marcasConProductos = useMemo(() => marcas.filter((m) => (brandCounts.get(m.id) ?? 0) > 0), [marcas, brandCounts]);

  // Índice de búsqueda precalculado
  const indexed = useMemo(
    () =>
      productos.map((p) => ({
        p,
        haystack: normalize([p.nombre, p.sku, p.brand?.nombre, p.category?.nombre].filter(Boolean).join(' ')),
      })),
    [productos]
  );

  const filteredProducts = useMemo(() => {
    const tokens = normalize(searchTerm).split(/\s+/).filter(Boolean);

    const result = indexed
      .filter(({ p, haystack }) => {
        if (tokens.length && !tokens.every((t) => haystack.includes(t))) return false;
        if (selectedCategories.length && !selectedCategories.includes(p.categoryId)) return false;
        if (selectedBrands.length && !(p.brandId && selectedBrands.includes(p.brandId))) return false;
        if (onlyOffers && !p.enOferta) return false;
        if (onlyStock && p.stock <= 0) return false;
        return true;
      })
      .map(({ p }) => p);

    const priceOf = (p: Producto) => (p.mostrarPrecio ? getPrecioFinal(p) : Number.POSITIVE_INFINITY);

    switch (sort) {
      case 'recientes':
        return [...result].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      case 'precio-asc':
        return [...result].sort((a, b) => priceOf(a) - priceOf(b));
      case 'precio-desc':
        return [...result].sort((a, b) => {
          const pa = priceOf(a);
          const pb = priceOf(b);
          if (pa === pb) return 0;
          if (pa === Number.POSITIVE_INFINITY) return 1;
          if (pb === Number.POSITIVE_INFINITY) return -1;
          return pb - pa;
        });
      case 'nombre':
        return [...result].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      default:
        return result;
    }
  }, [indexed, searchTerm, selectedCategories, selectedBrands, onlyOffers, onlyStock, sort]);

  // "Cargar más": el límite se reinicia solo cuando cambian los filtros
  const filterKey = JSON.stringify([searchTerm, selectedCategories, selectedBrands, onlyOffers, onlyStock, sort]);
  const limit = limitState.key === filterKey ? limitState.n : PAGE_SIZE;
  const visibleProducts = filteredProducts.slice(0, limit);
  const remaining = filteredProducts.length - visibleProducts.length;

  // Chips de filtros activos
  const activeChips: { key: string; label: string; onRemove: () => void }[] = [
    ...selectedCategories.map((id) => ({
      key: `c-${id}`,
      label: categorias.find((c) => c.id === id)?.nombre ?? 'Categoría',
      onRemove: () => toggleCategory(id),
    })),
    ...selectedBrands.map((id) => ({
      key: `b-${id}`,
      label: marcas.find((m) => m.id === id)?.nombre ?? 'Marca',
      onRemove: () => toggleBrand(id),
    })),
    ...(onlyOffers ? [{ key: 'offers', label: 'Ofertas', onRemove: () => setOnlyOffers(false) }] : []),
    ...(onlyStock ? [{ key: 'stock', label: 'Disponibles', onRemove: () => setOnlyStock(false) }] : []),
    ...(searchTerm.trim()
      ? [{ key: 'q', label: `“${searchTerm.trim()}”`, onRemove: () => setSearchTerm('') }]
      : []),
  ];

  const hasSidebar = !embedded && (categorias.length > 0 || marcasConProductos.length > 0);
  const noQuickFilter = !onlyOffers && !onlyStock && sort !== 'recientes';

  // ── Barra de búsqueda + orden ──
  const toolbar = (
    <div className="bento-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
      <div className="relative flex-1">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          placeholder="Buscar por nombre, marca o SKU…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          aria-label="Buscar productos"
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-10 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            aria-label="Borrar búsqueda"
            className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-slate-200 text-slate-600 transition hover:bg-slate-300"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 sm:flex-none">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Ordenar productos"
            style={{ appearance: 'none', WebkitAppearance: 'none', MozAppearance: 'none' }}
            className="w-full appearance-none rounded-2xl border border-slate-200 bg-white py-3 pl-4 pr-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:w-56"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>

        {hasSidebar && (
          <button
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 lg:hidden"
          >
            <SlidersHorizontal size={16} /> Filtros
          </button>
        )}
      </div>
    </div>
  );

  // ── Resultados ──
  const results = (
    <div className="min-w-0 flex-1">
      {/* Chips rápidos */}
      {!embedded && (
        <div className="hide-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
          <button
            onClick={() => {
              setOnlyOffers(false);
              setOnlyStock(false);
              setSort('relevancia');
            }}
            className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${
              noQuickFilter ? 'bg-slate-950 text-white shadow-md' : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setOnlyOffers((v) => !v)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold transition ${
              onlyOffers ? 'bg-red-600 text-white shadow-md shadow-red-600/25' : 'border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-red-600'
            }`}
          >
            <Flame size={14} /> Ofertas
          </button>
          <button
            onClick={() => setOnlyStock((v) => !v)}
            className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${
              onlyStock ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25' : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:text-emerald-700'
            }`}
          >
            Disponibles
          </button>
          <button
            onClick={() => setSort((s) => (s === 'recientes' ? 'relevancia' : 'recientes'))}
            className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${
              sort === 'recientes' ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25' : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700'
            }`}
          >
            Novedades
          </button>

          {/* Categorías (solo móvil / tablet; en desktop están en el sidebar) */}
          {categorias.length > 0 && <span className="mx-1 w-px shrink-0 self-stretch bg-slate-200 lg:hidden" />}
          {categorias.map((cat) => {
            const active = selectedCategories.includes(cat.id);
            return (
              <button
                key={cat.id}
                onClick={() => toggleCategory(cat.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition lg:hidden ${
                  active ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25' : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700'
                }`}
              >
                {cat.nombre}
              </button>
            );
          })}
        </div>
      )}

      {/* Resumen + filtros activos */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <p className="mr-2 text-sm text-slate-500" aria-live="polite">
          <strong className="font-extrabold text-slate-950">{filteredProducts.length}</strong>{' '}
          {filteredProducts.length === 1 ? 'producto' : 'productos'}
        </p>
        {activeChips.map((chip) => (
          <span
            key={chip.key}
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 py-1 pl-3 pr-1.5 text-xs font-bold text-blue-700"
          >
            {chip.label}
            <button
              onClick={chip.onRemove}
              aria-label={`Quitar filtro ${chip.label}`}
              className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-700 transition hover:bg-blue-200"
            >
              <X size={11} />
            </button>
          </span>
        ))}
        {activeChips.length > 1 && (
          <button onClick={clearAll} className="text-xs font-bold text-slate-500 underline-offset-4 transition hover:text-red-600 hover:underline">
            Limpiar todo
          </button>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="bento-card flex flex-col items-center border-dashed px-6 py-16 text-center">
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-slate-50 ring-8 ring-slate-50/60">
            <PackageOpen size={34} className="text-slate-400" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-950">No encontramos resultados</h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Ningún producto coincide con tu búsqueda o filtros. Prueba con otras palabras o quita algunos filtros.
          </p>
          <button
            onClick={clearAll}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
          >
            <RotateCcw size={15} /> Limpiar filtros
          </button>
          <Link href="/contacto#cotizar" className="mt-4 text-xs font-bold text-slate-500 underline-offset-4 transition hover:text-blue-600 hover:underline">
            ¿No encuentras lo que buscas? Pídenos una cotización
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visibleProducts.map((producto) => (
              <ProductCard key={producto.id} producto={producto} />
            ))}
          </div>

          {remaining > 0 && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={() => setLimitState({ key: filterKey, n: limit + PAGE_SIZE })}
                className="rounded-full border border-slate-200 bg-white px-8 py-3.5 text-sm font-bold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:text-blue-700 hover:shadow-md"
              >
                Mostrar más productos ({remaining})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );

  // ── Modo embebido ──
  if (embedded) {
    return (
      <div className="space-y-5">
        {toolbar}
        {results}
      </div>
    );
  }

  // ── Página completa ──
  return (
    <main className="min-h-screen bg-[#f4f6fb]">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 2xl:max-w-[1440px]">
        {/* Cabecera */}
        <header className="mb-6 flex flex-col gap-2 px-1">
          <nav aria-label="Migas de pan" className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <Link href="/" className="transition hover:text-blue-600">Inicio</Link>
            <span>/</span>
            <span className="text-slate-600">Catálogo</span>
          </nav>
          <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Catálogo de Productos</h1>
          <p className="max-w-2xl text-sm text-slate-500 sm:text-base">
            Equipos eléctricos, telecomunicaciones y seguridad de las mejores marcas. Busca, filtra y compra en línea.
          </p>
        </header>

        <div className="mb-5">{toolbar}</div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* SIDEBAR */}
          {hasSidebar && (
            <aside
              className={`w-full shrink-0 space-y-4 lg:sticky lg:top-32 lg:block lg:w-72 ${showFilters ? 'block' : 'hidden'}`}
            >
              {categorias.length > 0 && (
                <div className="bento-card p-5">
                  <h2 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-slate-950">
                    <Layers size={15} className="text-blue-600" /> Categorías
                  </h2>
                  <ul className="custom-scrollbar -mr-2 max-h-72 space-y-0.5 overflow-y-auto pr-2">
                    {categorias.map((cat) => {
                      const active = selectedCategories.includes(cat.id);
                      return (
                        <li key={cat.id}>
                          <button
                            onClick={() => toggleCategory(cat.id)}
                            aria-pressed={active}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                              active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              {active && <Check size={14} className="shrink-0" />}
                              <span className="truncate">{cat.nombre}</span>
                            </span>
                            <span className={`text-xs font-bold ${active ? 'text-blue-500' : 'text-slate-400'}`}>
                              {categoryCounts.get(cat.id) ?? 0}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {marcasConProductos.length > 0 && (
                <div className="bento-card p-5">
                  <h2 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-slate-950">
                    <Tags size={15} className="text-blue-600" /> Marcas
                  </h2>
                  <ul className="custom-scrollbar -mr-2 max-h-60 space-y-0.5 overflow-y-auto pr-2">
                    {marcasConProductos.map((marca) => {
                      const active = selectedBrands.includes(marca.id);
                      return (
                        <li key={marca.id}>
                          <button
                            onClick={() => toggleBrand(marca.id)}
                            aria-pressed={active}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                              active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              {active && <Check size={14} className="shrink-0" />}
                              <span className="truncate">{marca.nombre}</span>
                            </span>
                            <span className={`text-xs font-bold ${active ? 'text-blue-500' : 'text-slate-400'}`}>
                              {brandCounts.get(marca.id) ?? 0}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {activeChips.length > 0 && (
                <button
                  onClick={clearAll}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  <RotateCcw size={15} /> Limpiar filtros
                </button>
              )}
            </aside>
          )}

          {results}
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 20px; }
      `}</style>
    </main>
  );
}
