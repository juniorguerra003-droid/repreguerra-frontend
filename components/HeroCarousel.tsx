'use client';

/**
 * components/HeroCarousel.tsx
 *
 * Carrusel de banners administrables de borde a borde (se muestra DEBAJO del Hero principal).
 *  - Ocupa el 100% del ancho sin bordes redondeados ni márgenes laterales
 *  - Auto-play cada 4 s con barra de progreso, pausa al pasar el mouse
 *  - Controles discretos abajo a la derecha (< 1 / 2 >), teclado y swipe táctil
 *  - Solo se renderiza si existen banners activos con imagen
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
      className="group/carousel relative w-full select-none overflow-hidden bg-slate-950 outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30"
      style={{ height: 'clamp(145px, 31vw, 540px)' }}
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
          {banner.enlace_opcional ? (
            <Link href={banner.enlace_opcional} aria-label={banner.titulo} className="block h-full w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={banner.imagen_url}
                alt={banner.titulo}
                className="h-full w-full object-cover"
                loading={i === 0 ? 'eager' : 'lazy'}
              />
            </Link>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={banner.imagen_url}
              alt={banner.titulo}
              className="h-full w-full object-cover"
              loading={i === 0 ? 'eager' : 'lazy'}
            />
          )}
        </div>
      ))}

      {/* Controles discretos abajo a la derecha */}
      {count > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 sm:bottom-4">
            <div className="mx-auto flex max-w-7xl justify-end px-3 sm:px-6 2xl:max-w-[1440px]">
              <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full bg-slate-950/60 px-1.5 py-0.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-md sm:gap-1 sm:px-2 sm:py-1 sm:text-xs">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Banner anterior"
                  className="flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-white/20 sm:h-7 sm:w-7"
                >
                  <ChevronLeft size={14} strokeWidth={2.5} />
                </button>
                <span className="min-w-[2rem] text-center tabular-nums sm:min-w-[2.25rem]">
                  {current + 1} / {count}
                </span>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Siguiente banner"
                  className="flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-white/20 sm:h-7 sm:w-7"
                >
                  <ChevronRight size={14} strokeWidth={2.5} />
                </button>
              </div>
            </div>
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
