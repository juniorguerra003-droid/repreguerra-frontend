/**
 * components/HomeHero.tsx
 *
 * Hero principal de la tienda de borde a borde en tonos azul y blanco
 * (colores del logo de Representaciones Guerra): contenido alineado con el
 * Navbar a la izquierda y composición de estudio (videoportero, frente de
 * calle, interruptor y tablero eléctrico) anclada al borde derecho.
 */

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function HomeHero() {
  return (
    <section className="relative w-full overflow-hidden border-b border-blue-200/70 bg-gradient-to-br from-white via-[#EFF5FF] to-[#D6E6FF]">
      {/* Acento azul institucional en la esquina izquierda */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/4 h-72 w-72 rounded-full bg-blue-600/15 blur-3xl" />

      {/* Escena de estudio (desktop: anclada a la derecha y fundida sin costura hacia la izquierda) */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] overflow-hidden lg:block xl:w-[60%] 2xl:w-[56%]"
        style={{
          maskImage: 'linear-gradient(to right, transparent 0%, black 24%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 24%)',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-studio.jpg"
          alt="Videoportero, frente de calle, interruptor y tablero eléctrico"
          loading="eager"
          className="h-full w-full object-cover object-[75%_74%]"
        />
      </div>

      {/* Contenido alineado con el Navbar */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 2xl:max-w-[1440px]">
        <div className="relative z-10 grid lg:min-h-[460px] lg:grid-cols-[1.02fr_0.98fr] lg:items-center xl:min-h-[500px] 2xl:min-h-[550px]">
          <div className="flex flex-col items-start py-10 sm:py-12 lg:py-14 lg:pr-8">
            <p className="animate-fade-up inline-flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-blue-700">
              <span className="h-[2px] w-6 rounded-full bg-blue-600" />
              Equipamiento eléctrico y seguridad
            </p>

            <h1
              className="animate-fade-up mt-5 text-[clamp(2rem,4.3vw,3.35rem)] font-black leading-[1.04] tracking-tight text-[#0B1E59]"
              style={{ animationDelay: '70ms' }}
            >
              Energía y seguridad
              <br />
              para cada proyecto.
            </h1>

            <p
              className="animate-fade-up mt-4 max-w-md text-[15px] leading-relaxed text-slate-600 sm:text-base"
              style={{ animationDelay: '140ms' }}
            >
              Distribuidor autorizado Legrand y BTicino. Videoporteros, interruptores, tableros eléctricos y
              telecomunicaciones para proyectos residenciales y comerciales.
            </p>

            <div
              className="animate-fade-up mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
              style={{ animationDelay: '210ms' }}
            >
              <Link
                href="/catalogo"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:bg-blue-700"
              >
                Explorar catálogo
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/contacto#cotizar"
                className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-white/90 px-6 py-3.5 text-sm font-bold text-[#0B1E59] shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:bg-white"
              >
                Solicitar cotización
              </Link>
            </div>

            <p
              className="animate-fade-up mt-9 inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500"
              style={{ animationDelay: '280ms' }}
            >
              <span className="h-px w-6 shrink-0 bg-blue-300" />
              Para hogares, negocios y proyectos
            </p>
          </div>

          {/* Columna derecha reservada para la imagen en desktop */}
          <div className="hidden lg:block" aria-hidden="true" />
        </div>
      </div>

      {/* Escena de estudio en móvil / tablet */}
      <div
        className="relative aspect-[4/3] w-full overflow-hidden lg:hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 18%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 18%)',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-studio.jpg"
          alt="Videoportero, frente de calle, interruptor y tablero eléctrico"
          loading="eager"
          className="h-full w-full object-cover object-bottom"
        />
      </div>
    </section>
  );
}
