/**
 * components/HomeHero.tsx
 *
 * Tarjeta principal (Hero) de la página de inicio, estilo Bento / Tech-Hardware.
 * Server Component: no necesita interactividad.
 *
 *  - Izquierda: badge de ubicación, marca, subtítulo, descripción y CTAs
 *  - Derecha: collage con productos reales del catálogo (o fallback con categorías)
 */

import Link from 'next/link';
import {
  MapPin,
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  Truck,
  Headphones,
  DoorOpen,
  Plug,
  Phone,
  Siren,
} from 'lucide-react';
import { siteConfig, buildWhatsAppUrl } from '@/lib/constants';
import { formatPrice, getPrecioFinal } from '@/lib/api';
import type { Producto } from '@/types/store';

interface HomeHeroProps {
  featured: Producto[];
}

const FALLBACK_TILES = [
  { icon: DoorOpen, label: 'Videoporteros e Intercomunicadores', tone: 'bg-blue-50 text-blue-600' },
  { icon: Plug, label: 'Materiales Eléctricos', tone: 'bg-amber-50 text-amber-600' },
  { icon: Phone, label: 'Telecomunicaciones y Centrales', tone: 'bg-violet-50 text-violet-600' },
  { icon: Siren, label: 'Cercos y Seguridad', tone: 'bg-rose-50 text-rose-600' },
];

const TRUST_ITEMS = [
  { icon: ShieldCheck, label: 'Garantía real' },
  { icon: Truck, label: 'Envíos a todo el Perú' },
  { icon: Headphones, label: 'Asesoría especializada' },
];

function ProductTile({ producto, className = '' }: { producto: Producto; className?: string }) {
  const price = getPrecioFinal(producto);
  return (
    <Link
      href={`/producto/${producto.id}`}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-600/10 ${className}`}
    >
      {producto.category?.nombre && (
        <span className="z-10 self-start rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
          {producto.category.nombre}
        </span>
      )}
      <div className="relative my-2 min-h-0 flex-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={producto.imagen_url ?? ''}
          alt={producto.nombre}
          loading="eager"
          className="absolute inset-0 h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-end sm:justify-between sm:gap-2">
        <p className="line-clamp-2 text-xs font-bold leading-snug text-slate-900">{producto.nombre}</p>
        {producto.mostrarPrecio && (
          <span className="shrink-0 rounded-full bg-slate-950 px-2.5 py-1 text-[11px] font-bold text-white">
            S/ {formatPrice(price)}
          </span>
        )}
      </div>
    </Link>
  );
}

export default function HomeHero({ featured }: HomeHeroProps) {
  const tiles = featured.slice(0, 3);
  const hasCollage = tiles.length >= 3;

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-slate-200/80 bg-gradient-to-br from-white via-white to-blue-50/70 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_60px_-28px_rgba(37,99,235,0.25)]">
      {/* Decoración */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-200/40 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(rgb(148 163 184 / 0.35) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'linear-gradient(to bottom right, transparent 35%, black)',
          WebkitMaskImage: 'linear-gradient(to bottom right, transparent 35%, black)',
        }}
      />

      <div className="relative grid items-center gap-10 p-6 sm:p-10 lg:grid-cols-[1.02fr_1fr] lg:p-12">
        {/* ── Contenido ── */}
        <div className="flex flex-col items-start">
          <span
            className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm"
          >
            <MapPin size={13} className="text-blue-600" />
            Jr. Pachitea 373 · Desde {siteConfig.foundedYear} · WhatsApp Directo
          </span>

          <h1
            className="animate-fade-up mt-6 text-[clamp(1.6rem,5.4vw,3rem)] font-black uppercase leading-[1.04] tracking-tight text-slate-950"
            style={{ animationDelay: '80ms' }}
          >
            Representaciones
            <br />
            Guerra S.A.C.
          </h1>

          <p
            className="animate-fade-up mt-5 text-lg font-bold text-slate-900 sm:text-xl"
            style={{ animationDelay: '140ms' }}
          >
            {siteConfig.tagline}
          </p>

          <p
            className="animate-fade-up mt-3 max-w-lg text-[15px] leading-relaxed text-slate-500"
            style={{ animationDelay: '200ms' }}
          >
            Distribuidor autorizado Legrand y BTicino. Equipos y sistemas avanzados para proyectos residenciales,
            comerciales e industriales en todo el Perú.
          </p>

          <div
            className="animate-fade-up mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
            style={{ animationDelay: '260ms' }}
          >
            <Link
              href="/catalogo"
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700"
            >
              Explorar Catálogo
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href={buildWhatsAppUrl('Hola Representaciones Guerra, quisiera hacer una consulta.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-7 py-3.5 text-sm font-bold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:text-emerald-700"
            >
              <MessageCircle size={16} />
              Contacto Rápido
            </a>
          </div>

          <ul
            className="animate-fade-up mt-9 flex flex-wrap gap-x-6 gap-y-3 border-t border-slate-200/80 pt-6"
            style={{ animationDelay: '320ms' }}
          >
            {TRUST_ITEMS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-[13px] font-semibold text-slate-600">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Icon size={15} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* ── Visual ── */}
        <div className="animate-fade-up" style={{ animationDelay: '200ms' }}>
          {hasCollage ? (
            <div className="grid h-[340px] grid-cols-2 grid-rows-2 gap-3 sm:h-[420px]">
              <ProductTile producto={tiles[0]} className="row-span-2" />
              <ProductTile producto={tiles[1]} />
              <ProductTile producto={tiles[2]} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {FALLBACK_TILES.map(({ icon: Icon, label, tone }) => (
                <div
                  key={label}
                  className="flex min-h-[150px] flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
                    <Icon size={24} />
                  </span>
                  <p className="text-sm font-bold leading-snug text-slate-900">{label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
