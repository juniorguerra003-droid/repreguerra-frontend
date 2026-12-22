'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, MapPin, Mail, Phone, Clock, ArrowUpRight } from 'lucide-react';
import { siteConfig, formatPhone } from '@/lib/constants';
import BrandLogo from '@/components/BrandLogo';

const EXPLORE_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/catalogo', label: 'Catálogo de Productos' },
  { href: '/marcas', label: 'Marcas' },
  { href: '/servicios', label: 'Servicios' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/contacto', label: 'Contacto' },
];

const CUSTOMER_LINKS = [
  { href: '/mis-pedidos', label: 'Seguimiento de Pedidos' },
  { href: '/favoritos', label: 'Mis Favoritos' },
  { href: '/libro-de-reclamaciones', label: 'Libro de Reclamaciones' },
  { href: '/terminos', label: 'Términos y Condiciones' },
  { href: '/politicas-de-envio', label: 'Políticas de Envío' },
  { href: '/politicas-de-privacidad', label: 'Políticas de Privacidad' },
];

function FooterLinks({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h3 className="mb-5 text-xs font-extrabold uppercase tracking-[0.18em] text-white">{title}</h3>
      <ul className="space-y-3">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex w-fit items-center gap-1.5 text-sm text-slate-400 transition hover:text-white"
            >
              <ChevronRight size={13} className="text-blue-500 transition-transform group-hover:translate-x-0.5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const pathname = usePathname();

  // No mostrar el footer en las rutas de administrador
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="relative mt-auto overflow-hidden bg-slate-950 text-white">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/60 to-transparent" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-blue-600/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 2xl:max-w-[1440px]">
        {/* CTA superior */}
        <div className="mb-14 flex flex-col items-start justify-between gap-6 rounded-3xl border border-white/10 bg-gradient-to-br from-blue-600/20 via-slate-900 to-slate-900 p-7 sm:p-9 md:flex-row md:items-center">
          <div>
            <p className="eyebrow !text-blue-300">Proyectos y compras al por mayor</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">¿Necesitas asesoría para tu proyecto?</h2>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Cuéntanos qué necesitas y te enviaremos una cotización personalizada por WhatsApp.
            </p>
          </div>
          <Link
            href="/contacto#cotizar"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-slate-950 shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-50"
          >
            Solicitar Cotización <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Marca */}
          <div className="lg:col-span-4">
            <BrandLogo variant="dark" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
              Venta de equipos eléctricos, telecomunicaciones y seguridad. Distribuidor Legrand &amp; BTicino · Atención
              mayorista y minorista desde {siteConfig.foundedYear}.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0 text-blue-500" /> {siteConfig.addressShort}
              </li>
              <li className="flex items-start gap-3">
                <Phone size={16} className="mt-0.5 shrink-0 text-blue-500" />
                <span>
                  {siteConfig.whatsappNumbers.map((w) => formatPhone(w.number)).join(' · ')}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Mail size={16} className="mt-0.5 shrink-0 text-blue-500" />
                <a href={`mailto:${siteConfig.email}`} className="transition hover:text-white">
                  {siteConfig.email}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Clock size={16} className="mt-0.5 shrink-0 text-blue-500" />
                <span>
                  Lun–Vie 9:30–18:00 · Sáb 9:30–16:00
                </span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 lg:col-start-6">
            <FooterLinks title="Explorar" links={EXPLORE_LINKS} />
          </div>
          <div className="lg:col-span-4">
            <FooterLinks title="Atención al Cliente y Legal" links={CUSTOMER_LINKS} />
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-7 text-xs text-slate-500 md:flex-row">
          <p>
            © {new Date().getFullYear()} {siteConfig.legalName} Todos los derechos reservados.
          </p>

          <a
            href={siteConfig.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook de Representaciones Guerra"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:scale-110 hover:bg-blue-600"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
              <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
