'use client';

/**
 * components/Navbar.tsx
 *
 * Barra de navegación global de doble nivel (estilo e-commerce):
 *  - Fila 1 (blanca): Logo · Buscador protagonista con vista previa en vivo · Auth compacto · Carrito · Cotizar
 *  - Fila 2 (#F8FAFC, lg+): Botón ☰ Categorías (dropdown dinámico) · Enlaces · Dirección
 *  - Móvil / tablet: fila única compacta, búsqueda desplegable con vista previa y drawer lateral
 *  - Se oculta automáticamente en rutas /admin
 *  - z-index: Navbar 40 < CartDrawer 50 < Modales 60
 */

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShoppingCart,
  ShoppingBag,
  Menu,
  X,
  User,
  Package,
  Heart,
  LogOut,
  ChevronRight,
  ChevronDown,
  Search,
  MessageCircle,
  MapPin,
  Flame,
  LayoutGrid,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import CartDrawer from '@/components/CartDrawer';
import BrandLogo from '@/components/BrandLogo';
import { formatPrice, getPrecioFinal } from '@/lib/api';
import type { ApiResponse, Categoria, Producto } from '@/types/store';

// ─────────────────────────────────────────────
// Links y utilidades
// ─────────────────────────────────────────────

const NAV_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/catalogo', label: 'Catálogo' },
  { href: '/marcas', label: 'Marcas' },
  { href: '/servicios', label: 'Servicios' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/contacto', label: 'Contacto' },
] as const;

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const MAX_SUGGESTIONS = 6;

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function isLinkActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/catalogo') return pathname.startsWith('/catalogo') || pathname.startsWith('/producto');
  return pathname.startsWith(href);
}

// ─────────────────────────────────────────────
// Componente principal
// ─────────────────────────────────────────────

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems } = useCart();
  const { user, isHydrated, logout } = useAuth();

  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [scrolled, setScrolled] = useState(false);

  // Estado del buscador en vivo
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Producto[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);
  const desktopSearchRef = useRef<HTMLFormElement>(null);
  const mobileSearchRef = useRef<HTMLFormElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const productsLoadedRef = useRef(false);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const isAdminRoute = pathname.startsWith('/admin');

  // Cargar categorías activas para el menú desplegable "Categorías"
  useEffect(() => {
    if (isAdminRoute) return;
    let cancelled = false;

    const loadCategories = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/categories`);
        if (!res.ok) return;
        const json: ApiResponse<Categoria[]> = await res.json();
        if (!cancelled && json.success && Array.isArray(json.data)) {
          setCategories(json.data.filter((c) => c.estado !== false));
        }
      } catch {
        // Falla silenciosamente a lista vacía si el backend no está accesible
      }
    };

    loadCategories();
    return () => {
      cancelled = true;
    };
  }, [isAdminRoute]);

  // Carga diferida de productos activos al enfocar o escribir en el buscador
  const ensureProductsLoaded = useCallback(async () => {
    if (productsLoadedRef.current) return;
    productsLoadedRef.current = true;
    setLoadingProducts(true);
    try {
      const res = await fetch(`${API_BASE}/api/products`);
      if (!res.ok) throw new Error('Error al obtener productos');
      const json: ApiResponse<Producto[]> = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setProducts(json.data.filter((p) => p.estado));
      } else {
        productsLoadedRef.current = false;
      }
    } catch {
      productsLoadedRef.current = false;
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  // Índice precalculado sin tildes para filtrado instantáneo
  const indexedProducts = useMemo(
    () =>
      products.map((p) => ({
        p,
        haystack: normalize([p.nombre, p.sku, p.brand?.nombre, p.category?.nombre].filter(Boolean).join(' ')),
      })),
    [products]
  );

  const matchedProducts = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const tokens = normalize(trimmed).split(/\s+/).filter(Boolean);
    return indexedProducts.filter(({ haystack }) => tokens.every((t) => haystack.includes(t))).map(({ p }) => p);
  }, [indexedProducts, query]);

  const totalMatches = matchedProducts.length;
  const previewProducts = matchedProducts.slice(0, MAX_SUGGESTIONS);
  const showSuggestions = suggestionsOpen && query.trim().length > 0;

  // Sombra al hacer scroll
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 8);
    handler();
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  // Cerrar paneles al navegar
  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setUserMenuOpen(false);
    setCategoriesOpen(false);
    setSuggestionsOpen(false);
    setActiveIndex(-1);
  }, [pathname]);

  // Cerrar menú de usuario al hacer clic fuera
  useEffect(() => {
    if (!userMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [userMenuOpen]);

  // Cerrar menú de categorías al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!categoriesOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (categoriesRef.current && !categoriesRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCategoriesOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [categoriesOpen]);

  // Cerrar sugerencias de búsqueda al hacer clic fuera de ambos formularios
  useEffect(() => {
    if (!suggestionsOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target);
      const inMobile = mobileSearchRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setSuggestionsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [suggestionsOpen]);

  // Enfocar el buscador móvil al abrirse
  useEffect(() => {
    if (searchOpen) mobileSearchInputRef.current?.focus();
  }, [searchOpen]);

  const closeSearchOverlay = () => {
    setSuggestionsOpen(false);
    setActiveIndex(-1);
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(-1);
    setSuggestionsOpen(true);
    ensureProductsLoaded();
  };

  const handleInputFocus = () => {
    setSuggestionsOpen(true);
    ensureProductsLoaded();
  };

  const handleClearQuery = (mode: 'desktop' | 'mobile') => {
    setQuery('');
    setActiveIndex(-1);
    setSuggestionsOpen(false);
    if (mode === 'desktop') {
      desktopSearchInputRef.current?.focus();
    } else {
      mobileSearchInputRef.current?.focus();
    }
  };

  const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      if (!showSuggestions || previewProducts.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % previewProducts.length);
    } else if (e.key === 'ArrowUp') {
      if (!showSuggestions || previewProducts.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? -1 : prev - 1));
    } else if (e.key === 'Enter') {
      if (suggestionsOpen && activeIndex >= 0 && previewProducts[activeIndex]) {
        e.preventDefault();
        const selected = previewProducts[activeIndex];
        closeSearchOverlay();
        router.push(`/producto/${selected.id}`);
      }
    } else if (e.key === 'Escape') {
      setSuggestionsOpen(false);
      setActiveIndex(-1);
    }
  };

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = query.trim();
    closeSearchOverlay();
    setCategoriesOpen(false);
    router.push(q ? `/catalogo?q=${encodeURIComponent(q)}` : '/catalogo');
  };

  const renderSuggestionsPanel = (isMobile: boolean) => {
    const trimmed = query.trim();
    return (
      <div
        role="listbox"
        aria-label="Resultados de búsqueda"
        className={`overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/15 ${
          isMobile ? 'mt-2' : 'absolute left-0 right-0 top-full z-50 mt-2'
        }`}
      >
        {loadingProducts && products.length === 0 ? (
          <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm font-medium text-slate-500">
            <Loader2 size={16} className="animate-spin text-blue-600" />
            Buscando productos...
          </div>
        ) : previewProducts.length === 0 ? (
          <div className="px-5 py-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No encontramos productos para <span className="text-slate-950">“{trimmed}”</span>
            </p>
            <Link
              href="/catalogo"
              onClick={closeSearchOverlay}
              className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-blue-600 transition hover:text-blue-800 hover:underline"
            >
              Ver todo el catálogo <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <>
            <ul className="max-h-[340px] divide-y divide-slate-100 overflow-y-auto py-1">
              {previewProducts.map((p, idx) => {
                const precioBase = parseFloat(p.precio || '0');
                const precioOferta = p.precioOferta ? parseFloat(p.precioOferta) : null;
                const enOfertaActiva = p.enOferta && precioOferta !== null && precioOferta > 0;
                const precioFinal = getPrecioFinal(p);
                const metaParts = [p.brand?.nombre || p.category?.nombre, `SKU: ${p.sku}`].filter(Boolean);

                return (
                  <li key={p.id} role="option" aria-selected={activeIndex === idx}>
                    <Link
                      href={`/producto/${p.id}`}
                      onClick={closeSearchOverlay}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 transition ${
                        activeIndex === idx ? 'bg-blue-50/90' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-1.5">
                        {p.imagen_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.imagen_url}
                            alt={p.nombre}
                            className="h-full w-full object-contain mix-blend-multiply"
                          />
                        ) : (
                          <ShoppingBag size={18} className="text-slate-300" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{p.nombre}</p>
                        <p className="truncate text-[11px] text-slate-400">{metaParts.join(' · ')}</p>
                      </div>

                      <div className="shrink-0 text-right">
                        {p.mostrarPrecio ? (
                          <div className="flex flex-col items-end">
                            {enOfertaActiva && (
                              <span className="text-[10px] font-semibold text-slate-400 line-through">
                                S/ {formatPrice(precioBase)}
                              </span>
                            )}
                            <span
                              className={`text-sm font-extrabold ${
                                enOfertaActiva ? 'text-red-600' : 'text-slate-900'
                              }`}
                            >
                              S/ {formatPrice(precioFinal)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs font-bold text-emerald-600">Cotizar</span>
                        )}
                        {p.stock <= 0 && (
                          <span className="mt-0.5 block text-[10px] font-bold text-slate-400">Agotado</span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
              <Link
                href={`/catalogo?q=${encodeURIComponent(trimmed)}`}
                onClick={closeSearchOverlay}
                className="flex items-center justify-center gap-1.5 text-xs font-bold text-blue-600 transition hover:text-blue-800"
              >
                Ver todos los resultados ({totalMatches})
                <ArrowRight size={14} />
              </Link>
            </div>
          </>
        )}
      </div>
    );
  };

  // No renderizar en rutas de admin
  if (isAdminRoute) return null;

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full border-b bg-white/95 backdrop-blur-xl transition-shadow duration-300 ${
          scrolled
            ? 'border-slate-200 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.22)]'
            : 'border-slate-200/70 shadow-none'
        }`}
      >
        {/* ── Fila 1: Logo · Buscador protagonista · Usuario · Carrito · Cotizar ── */}
        <div className="bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 2xl:max-w-[1440px]">
            <div className="flex h-16 items-center justify-between gap-3 sm:h-[68px] sm:gap-5">
              {/* Logo */}
              <BrandLogo id="navbar-logo" />

              {/* Buscador protagonista (md+) */}
              <form
                ref={desktopSearchRef}
                onSubmit={handleSearch}
                role="search"
                className="relative hidden max-w-2xl flex-1 md:block"
              >
                <div className="relative w-full">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    ref={desktopSearchInputRef}
                    type="search"
                    value={query}
                    onChange={(e) => handleQueryChange(e.target.value)}
                    onFocus={handleInputFocus}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Buscar videoporteros, tableros Legrand, SKU..."
                    aria-label="Buscar equipos"
                    aria-expanded={showSuggestions}
                    aria-autocomplete="list"
                    autoComplete="off"
                    className="w-full rounded-full border border-slate-200 bg-slate-50/90 py-2.5 pl-11 pr-20 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  />
                  {query.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleClearQuery('desktop')}
                      aria-label="Borrar búsqueda"
                      className="absolute right-12 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-slate-200/80 text-slate-500 transition hover:bg-slate-300 hover:text-slate-700"
                    >
                      <X size={13} />
                    </button>
                  )}
                  <button
                    type="submit"
                    aria-label="Buscar"
                    className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition hover:bg-blue-700"
                  >
                    <Search size={16} />
                  </button>
                </div>

                {showSuggestions && renderSuggestionsPanel(false)}
              </form>

              {/* Zona derecha */}
              <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                {/* Lupa móvil (< md) */}
                <button
                  type="button"
                  onClick={() => setSearchOpen((v) => !v)}
                  aria-label="Buscar equipos"
                  aria-expanded={searchOpen}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 md:hidden"
                >
                  {searchOpen ? <X size={18} /> : <Search size={18} />}
                </button>

                {/* Auth compacto (md+) */}
                {isHydrated && (
                  <div className="hidden md:block">
                    {user ? (
                      <div className="relative" ref={userMenuRef}>
                        <button
                          type="button"
                          onClick={() => setUserMenuOpen((v) => !v)}
                          aria-haspopup="menu"
                          aria-expanded={userMenuOpen}
                          className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition hover:bg-slate-100"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-[#0B1E59] ring-1 ring-slate-200/80">
                            {user.nombre.charAt(0).toUpperCase()}
                          </span>
                          <span className="hidden max-w-[96px] truncate text-sm font-semibold text-slate-700 lg:block">
                            {user.nombre.split(' ')[0]}
                          </span>
                          <ChevronDown
                            size={14}
                            className={`text-slate-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`}
                          />
                        </button>

                        <div
                          role="menu"
                          className={`absolute right-0 top-full z-50 mt-2 w-56 origin-top-right rounded-2xl border border-slate-100 bg-white p-2 shadow-2xl shadow-slate-900/10 transition-all duration-200 ${
                            userMenuOpen ? 'visible scale-100 opacity-100' : 'invisible scale-95 opacity-0'
                          }`}
                        >
                          <Link
                            href="/perfil"
                            role="menuitem"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                          >
                            <User size={16} /> Mi Perfil
                          </Link>
                          <Link
                            href="/mis-pedidos"
                            id="nav-mis-pedidos"
                            role="menuitem"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Package size={16} /> Mis Pedidos
                          </Link>
                          <Link
                            href="/favoritos"
                            role="menuitem"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-500"
                          >
                            <Heart size={16} /> Favoritos
                          </Link>
                          <div className="my-1 h-px bg-slate-100" />
                          <button
                            id="nav-logout-btn"
                            role="menuitem"
                            onClick={logout}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <LogOut size={16} /> Cerrar Sesión
                          </button>
                        </div>
                      </div>
                    ) : (
                      <Link
                        href="/login"
                        id="nav-login-btn"
                        className="flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 text-[13px] font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <User size={16} />
                        <span className="hidden lg:inline">Iniciar Sesión</span>
                      </Link>
                    )}
                  </div>
                )}

                {/* Carrito */}
                <button
                  id="cart-open-btn"
                  onClick={openCart}
                  aria-label={`Abrir carrito, ${totalItems} productos`}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 hover:text-blue-700"
                >
                  <ShoppingCart size={20} />
                  {totalItems > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-extrabold text-white shadow-md ring-2 ring-white">
                      {totalItems}
                    </span>
                  )}
                </button>

                {/* CTA compacto */}
                <Link
                  href="/contacto#cotizar"
                  className="hidden items-center justify-center whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2.5 text-[13px] font-bold text-white shadow-md shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700 sm:inline-flex"
                >
                  Cotizar
                </Link>

                {/* Hamburguesa (< lg) */}
                <button
                  id="mobile-menu-toggle"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label="Menú de navegación"
                  aria-expanded={mobileMenuOpen}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 lg:hidden"
                >
                  {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Fila 2: Categorías · Enlaces · Ubicación (lg+) ── */}
        <div className="hidden border-t border-slate-100 bg-[#F8FAFC] lg:block">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 2xl:max-w-[1440px]">
            <div className="flex h-12 items-center justify-between gap-4">
              <div className="flex items-center gap-5 xl:gap-6">
                {/* Dropdown Categorías */}
                <div className="relative" ref={categoriesRef}>
                  <button
                    type="button"
                    onClick={() => setCategoriesOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={categoriesOpen}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0B1E59] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#142D7A]"
                  >
                    <Menu size={15} />
                    Categorías
                    <ChevronDown
                      size={13}
                      className={`transition-transform ${categoriesOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  <div
                    role="menu"
                    className={`absolute left-0 top-full z-50 mt-2 w-64 origin-top-left rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xl shadow-slate-900/10 transition-all duration-200 ${
                      categoriesOpen ? 'visible scale-100 opacity-100' : 'invisible scale-95 opacity-0'
                    }`}
                  >
                    {categories.length > 0 && (
                      <>
                        <div className="max-h-72 space-y-0.5 overflow-y-auto">
                          {categories.map((cat) => (
                            <Link
                              key={cat.id}
                              href={`/catalogo?categoria=${cat.id}`}
                              role="menuitem"
                              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                            >
                              <span className="truncate">{cat.nombre}</span>
                              <ChevronRight size={14} className="shrink-0 text-slate-300" />
                            </Link>
                          ))}
                        </div>
                        <div className="my-1.5 h-px bg-slate-100" />
                      </>
                    )}
                    <Link
                      href="/catalogo?ofertas=true"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <Flame size={15} /> Ofertas destacadas
                    </Link>
                    <Link
                      href="/catalogo"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                    >
                      <LayoutGrid size={15} /> Ver todo el catálogo
                    </Link>
                  </div>
                </div>

                {/* Enlaces principales */}
                <nav id="navbar-desktop-nav" aria-label="Principal" className="flex items-center gap-1">
                  {NAV_LINKS.map(({ href, label }) => {
                    const active = isLinkActive(pathname, href);
                    return (
                      <Link
                        key={href}
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition ${
                          active
                            ? 'bg-blue-50/90 text-blue-700'
                            : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-950'
                        }`}
                      >
                        {label}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* Ubicación */}
              <Link
                href="/contacto"
                className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-blue-600 xl:inline-flex"
              >
                <MapPin size={14} className="text-slate-400" />
                Jr. Pachitea 373, Lima
              </Link>
            </div>
          </div>
        </div>

        {/* ── Panel de búsqueda móvil (< md) ── */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out md:hidden ${
            searchOpen ? 'max-h-[560px] opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <form
            ref={mobileSearchRef}
            onSubmit={handleSearch}
            role="search"
            className="mx-auto max-w-7xl px-4 pb-3 pt-1 sm:px-6"
          >
            <div className="relative w-full">
              <Search
                size={16}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={mobileSearchInputRef}
                type="search"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onFocus={handleInputFocus}
                onKeyDown={handleSearchKeyDown}
                placeholder="Buscar equipos, SKU..."
                aria-label="Buscar equipos"
                aria-expanded={showSuggestions}
                aria-autocomplete="list"
                autoComplete="off"
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-[76px] text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearQuery('mobile')}
                  aria-label="Borrar búsqueda"
                  className="absolute right-11 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-slate-200/80 text-slate-500 transition hover:bg-slate-300 hover:text-slate-700"
                >
                  <X size={13} />
                </button>
              )}
              <button
                type="submit"
                aria-label="Buscar"
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition hover:bg-blue-700"
              >
                <Search size={15} />
              </button>
            </div>

            {showSuggestions && renderSuggestionsPanel(true)}
          </form>
        </div>

        {/* ── Menú móvil / tablet (< lg) ── */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out lg:hidden ${
            mobileMenuOpen ? 'max-h-[820px] opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="max-h-[75vh] space-y-1 overflow-y-auto border-t border-slate-100 bg-white/95 px-4 pb-5 pt-3 sm:px-6">
            {NAV_LINKS.map(({ href, label }) => {
              const active = isLinkActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                    active ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50 hover:text-blue-700'
                  }`}
                >
                  {label}
                  <ChevronRight size={16} className={active ? 'text-blue-400' : 'text-slate-300'} />
                </Link>
              );
            })}

            {categories.length > 0 && (
              <>
                <div className="my-2 h-px bg-slate-100" />
                <p className="px-4 py-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Categorías
                </p>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/catalogo?categoria=${cat.id}`}
                    className="flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                  >
                    <span className="truncate">{cat.nombre}</span>
                    <ChevronRight size={15} className="shrink-0 text-slate-300" />
                  </Link>
                ))}
              </>
            )}

            <Link
              href="/contacto#cotizar"
              className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
            >
              <MessageCircle size={17} /> Solicitar Cotización
            </Link>

            <div className="my-2 h-px bg-slate-100" />

            {isHydrated &&
              (user ? (
                <div className="space-y-1">
                  <div className="px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Hola, {user.nombre.split(' ')[0]}
                  </div>
                  <Link
                    href="/perfil"
                    className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                  >
                    <User size={17} className="text-blue-500" /> Mi Perfil
                  </Link>
                  <Link
                    href="/mis-pedidos"
                    className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Package size={17} className="text-blue-500" /> Mis Pedidos
                  </Link>
                  <Link
                    href="/favoritos"
                    className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-red-50 hover:text-red-500"
                  >
                    <Heart size={17} className="text-red-500" /> Favoritos
                  </Link>
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50"
                  >
                    <LogOut size={17} /> Cerrar Sesión
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 pt-1">
                  <Link
                    href="/login"
                    className="flex-1 rounded-2xl border border-slate-200 py-3 text-center text-sm font-bold text-slate-800 transition hover:bg-slate-50"
                  >
                    Iniciar Sesión
                  </Link>
                  <Link
                    href="/registro"
                    className="flex-1 rounded-2xl bg-slate-950 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800"
                  >
                    Registrarse
                  </Link>
                </div>
              ))}
          </div>
        </div>
      </header>

      {/* CartDrawer — z-50 (por encima del Navbar z-40) */}
      <CartDrawer open={cartOpen} onClose={closeCart} />
    </>
  );
}
