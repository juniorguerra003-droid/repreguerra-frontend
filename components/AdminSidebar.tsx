'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Tags,
  Bookmark,
  ShoppingCart,
  Image as ImageIcon,
  BookOpen,
  Users,
  Menu,
  X,
  LogOut,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { getAdminUser, logoutAdmin, type AdminUser } from '@/lib/adminAuth';

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN'] },
  { href: '/admin/pedidos', label: 'Pedidos', icon: ShoppingCart, roles: ['SUPER_ADMIN', 'VENDEDOR', 'ALMACEN'] },
  { href: '/admin/productos', label: 'Productos', icon: Package, roles: ['SUPER_ADMIN', 'VENDEDOR', 'ALMACEN'] },
  { href: '/admin/categorias', label: 'Categorías', icon: Tags, roles: ['SUPER_ADMIN', 'VENDEDOR', 'ALMACEN'] },
  { href: '/admin/marcas', label: 'Marcas', icon: Bookmark, roles: ['SUPER_ADMIN', 'VENDEDOR', 'ALMACEN'] },
  { href: '/admin/publicidad', label: 'Banners', icon: ImageIcon, roles: ['SUPER_ADMIN', 'VENDEDOR'] },
  { href: '/admin/reclamos', label: 'Reclamos', icon: BookOpen, roles: ['SUPER_ADMIN', 'VENDEDOR'] },
  { href: '/admin/usuarios', label: 'Usuarios y Auditoría', icon: Users, roles: ['SUPER_ADMIN'] },
];

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  VENDEDOR: 'Vendedor',
  ALMACEN: 'Almacén',
};

export default function AdminSidebar() {
  const pathname = usePathname();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setUser(getAdminUser());
  }, [pathname]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const userRole = user?.rol || '';
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(userRole));

  const isRouteActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const currentTitle =
    visibleItems.find((item) => isRouteActive(item.href))?.label || 'Panel Administrativo';

  const initials = (user?.nombre || 'A')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handleLogout = () => {
    logoutAdmin('/admin/login');
  };

  return (
    <>
      {/* TOP BAR MÓVIL + DESKTOP */}
      <header className="lg:hidden sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800 px-4 h-16 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="p-2 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
              RG Admin
            </p>
            <p className="text-sm font-bold text-white truncate">{currentTitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 text-xs font-bold border border-rose-500/30 transition-colors"
        >
          <LogOut size={14} />
          Salir
        </button>
      </header>

      {/* OVERLAY MÓVIL */}
      {menuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* SIDEBAR CORPORATIVO */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 shrink-0 bg-slate-950 text-slate-100 border-r border-slate-800/80 flex flex-col justify-between transition-transform duration-200 ease-out ${
          menuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="px-6 py-5 border-b border-slate-800/80 flex items-center justify-between">
            <Link href={userRole === 'SUPER_ADMIN' ? '/admin' : '/admin/productos'} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white font-black text-sm flex items-center justify-center shadow-lg shadow-blue-600/25">
                RG
              </div>
              <div>
                <p className="font-extrabold text-sm tracking-tight text-white leading-none">
                  RepreGuerra
                </p>
                <p className="text-[11px] font-semibold text-blue-400 mt-1 flex items-center gap-1">
                  <ShieldCheck size={12} /> Back-Office
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Cerrar menú lateral"
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation */}
          <div className="px-4 py-5 overflow-y-auto flex-1">
            <p className="px-3 mb-2.5 text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Gestión Comercial
            </p>
            <nav className="space-y-1">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      active
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <Icon
                      size={18}
                      className={active ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer: Usuario + Ir a Tienda + Cerrar Sesión */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/50 space-y-3">
          {user && (
            <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800">
              <div className="w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-300 font-extrabold text-xs flex items-center justify-center shrink-0">
                {initials || 'AD'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{user.nombre}</p>
                <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
              </div>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30 shrink-0">
                {ROLE_LABELS[user.rol] || user.rol}
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-300 bg-slate-900 hover:bg-slate-800 hover:text-white border border-slate-800 transition-colors"
            >
              <ExternalLink size={14} />
              Tienda
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 hover:text-rose-200 border border-rose-500/25 transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              Cerrar sesión
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
