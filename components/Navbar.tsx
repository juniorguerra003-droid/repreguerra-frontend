'use client';

/**
 * components/Navbar.tsx
 *
 * Barra de navegación corporativa global (estilo Bento / Tech-Hardware).
 *
 *  - Sticky top, glassmorphism blanco + sombra al hacer scroll
 *  - Izquierda: BrandLogo · Centro: Inicio, Catálogo, Marcas, Servicios,
 *    Nosotros, Contacto · Derecha: búsqueda, auth, carrito y CTA de cotización
 *  - Búsqueda → /catalogo?q=… (inline en 2xl, panel desplegable en pantallas menores)
 *  - Menú hamburguesa en móvil / tablet
 *  - Se oculta en rutas /admin
 *  - z-index: Navbar 40 < CartDrawer 50 < Modales 60
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShoppingCart,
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
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import CartDrawer from '@/components/CartDrawer';
import BrandLogo from '@/components/BrandLogo';

// ─────────────────────────────────────────────
// Links de navegación
// ─────────────────────────────────────────────

const NAV_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/catalogo', label: 'Catálogo' },
  { href: '/marcas', label: 'Marcas' },
  { href: '/servicios', label: 'Servicios' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/contacto', label: 'Contacto' },
] as const;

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
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState('');

  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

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
  }, [pathname]);

  // Cerrar el menú de usuario al hacer clic fuera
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

  // Enfocar el buscador cuando se abre el panel
  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    router.push(q ? `/catalogo?q=${encodeURIComponent(q)}` : '/catalogo');
  };

  // No renderizar en rutas de admin
  if (pathname.startsWith('/admin')) return null;

  const searchField = (
    <div className="relative w-full">
      <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        ref={searchInputRef}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar equipos…"
        aria-label="Buscar equipos"
        className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
      />
    </div>
  );

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full border-b bg-white/85 backdrop-blur-xl transition-shadow duration-300 ${
          scrolled
            ? 'border-slate-200 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.22)]'
            : 'border-slate-200/60 shadow-none'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-2 sm:h-[68px] sm:gap-4">
            {/* ── Logo ── */}
            <BrandLogo id="navbar-logo" />

            {/* ── Nav links (desktop xl+) ── */}
            <nav className="hidden items-center gap-0.5 xl:flex" id="navbar-desktop-nav" aria-label="Principal">
              {NAV_LINKS.map(({ href, label }) => {
                const active = isLinkActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`relative rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>

            {/* ── Zona derecha ── */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {/* Buscador inline (2xl) */}
              <form onSubmit={handleSearch} className="mr-1 hidden w-56 2xl:block" role="search">
                {searchField}
              </form>

              {/* Botón de búsqueda (< 2xl) */}
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Buscar equipos"
                aria-expanded={searchOpen}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:h-11 sm:w-11 2xl:hidden"
              >
                {searchOpen ? <X size={18} /> : <Search size={18} />}
              </button>

              {/* Auth (solo md+; en móvil va dentro del menú) */}
              {isHydrated && (
                <div className="hidden md:block">
                  {user ? (
                    <div className="relative" ref={userMenuRef}>
                      <button
                        type="button"
                        onClick={() => setUserMenuOpen((v) => !v)}
                        aria-haspopup="menu"
                        aria-expanded={userMenuOpen}
                        className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 transition hover:border-blue-200 hover:bg-blue-50/60"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-sm">
                          {user.nombre.charAt(0).toUpperCase()}
                        </span>
                        <span className="hidden text-sm font-medium text-slate-600 lg:block">
                          Hola, <strong className="text-slate-950">{user.nombre.split(' ')[0]}</strong>
                        </span>
                        <ChevronDown
                          size={14}
                          className={`text-slate-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`}
                        />
                      </button>

                      <div
                        role="menu"
                        className={`absolute right-0 top-full z-50 mt-2 w-56 origin-top-right rounded-2xl border border-slate-100 bg-white p-2 shadow-2xl shadow-slate-900/10 transition-all duration-200 ${
                          userMenuOpen
                            ? 'visible scale-100 opacity-100'
                            : 'invisible scale-95 opacity-0'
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
                      className="flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-[13px] font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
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
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:h-11 sm:w-11"
              >
                <ShoppingCart size={18} />
                {totalItems > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-extrabold text-white shadow-md ring-2 ring-white">
                    {totalItems}
                  </span>
                )}
              </button>

              {/* CTA cotización (lg+) */}
              <Link
                href="/contacto#cotizar"
                className="hidden items-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-[13px] font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-blue-600/35 lg:inline-flex"
              >
                Solicitar Cotización
              </Link>

              {/* Hamburguesa (< xl) */}
              <button
                id="mobile-menu-toggle"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Menú de navegación"
                aria-expanded={mobileMenuOpen}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 sm:h-11 sm:w-11 xl:hidden"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Panel de búsqueda (< 2xl) ── */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out 2xl:hidden ${
            searchOpen ? 'max-h-24 opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <form onSubmit={handleSearch} role="search" className="mx-auto max-w-7xl px-4 pb-4 pt-1 sm:px-6">
            {searchField}
          </form>
        </div>

        {/* ── Menú móvil / tablet ── */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out xl:hidden ${
            mobileMenuOpen ? 'max-h-[640px] opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="space-y-1 border-t border-slate-100 bg-white/95 px-4 pb-5 pt-3 sm:px-6">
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

            <Link
              href="/contacto#cotizar"
              className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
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
