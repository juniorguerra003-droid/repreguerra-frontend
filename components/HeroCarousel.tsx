'use client';

/**
 * components/HeroCarousel.tsx
 *
 * Carrusel de banners administrables (se muestra DEBAJO del Hero principal).
 *  - Auto-play cada 4 s con barra de progreso, pausa al pasar el mouse
 *  - Flechas, indicadores, teclado (con foco en el carrusel) y swipe táctil
 *  - Solo se renderiza si existen banners activos
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import type { Banner } from '@/types/store';

export type { Banner };

interface HeroCarouselProps {
  banners: Banner[];
}

const AUTOPLAY_MS = 4000;

export default function HeroCarousel({ banners: allBanners }: HeroCarouselProps) {
  // Ignora banners sin imagen válida (evita slides vacíos)
  const banners = useMemo(() => allBanners.filter((b) => b.imagen_url?.trim()), [allBanners]);
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = banners.length;

  const goTo = useCallback((index: number) => setCurrent(((index % count) + count) % count), [count]);
  const next = useCallback(() => setCurrent((c) => (c + 1) % count), [count]);
  const prev = useCallback(() => setCurrent((c) => (c - 1 + count) % count), [count]);

  // Auto-avance
  useEffect(() => {
    if (isPaused || count <= 1) return;
    const id = setTimeout(next, AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [current, isPaused, count, next]);

  if (count === 0) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') prev();
    if (e.key === 'ArrowRight') next();
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 50) {
      if (delta < 0) {
        next();
      } else {
        prev();
      }
    }
  };

  return (
    <section
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Banners destacados"
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={handleTouchEnd}
      className="group/carousel relative select-none overflow-hidden rounded-[2rem] border border-slate-200/80 bg-slate-950 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_60px_-28px_rgba(15,23,42,0.35)] outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30"
      style={{ height: 'clamp(220px, 34vw, 440px)' }}
    >
      {/* Slides */}
      {banners.map((banner, i) => (
        <div
          key={banner.id}
          aria-hidden={i !== current}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            i === current ? 'z-[1] opacity-100' : 'pointer-events-none z-0 opacity-0'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={banner.imagen_url}
            alt={banner.titulo}
            className="absolute inset-0 h-full w-full object-cover"
            loading={i === 0 ? 'eager' : 'lazy'}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 z-[2] flex flex-col items-start px-6 pb-14 sm:px-12 sm:pb-16">
            <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white backdrop-blur-md">
              <Sparkles size={11} /> Destacado
            </span>
            <h2 className="max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              {banner.titulo}
            </h2>
            {banner.enlace_opcional && (
              <Link
                href={banner.enlace_opcional}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-900 shadow-xl transition hover:bg-blue-50"
              >
                Ver más <ChevronRight size={16} />
              </Link>
            )}
          </div>
        </div>
      ))}

      {/* Flechas */}
      {count > 1 && (
        <>
          <button
            onClick={prev}
            aria-label="Banner anterior"
            className="absolute left-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-xl backdrop-blur transition hover:scale-110 hover:bg-white sm:left-5 sm:flex"
          >
            <ChevronLeft size={22} strokeWidth={2.5} />
          </button>
          <button
            onClick={next}
            aria-label="Siguiente banner"
            className="absolute right-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-xl backdrop-blur transition hover:scale-110 hover:bg-white sm:right-5 sm:flex"
          >
            <ChevronRight size={22} strokeWidth={2.5} />
          </button>

          {/* Indicadores */}
          <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
            {banners.map((b, i) => (
              <button
                key={b.id}
                onClick={() => goTo(i)}
                aria-label={`Ir al banner ${i + 1}`}
                aria-current={i === current}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === current ? 'w-8 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>

          {/* Barra de progreso */}
          <div className="absolute inset-x-0 bottom-0 z-20 h-1 bg-white/15">
            <div
              key={`${current}-${isPaused}`}
              className="h-full bg-blue-500"
              style={{
                animation: isPaused ? 'none' : `bannerProgress ${AUTOPLAY_MS}ms linear forwards`,
              }}
            />
          </div>
        </>
      )}

      <style>{`
        @keyframes bannerProgress {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </section>
  );
}
