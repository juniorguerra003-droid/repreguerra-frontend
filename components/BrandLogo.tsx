'use client';

/**
 * components/BrandLogo.tsx
 *
 * Marca de la empresa: isotipo (foto de la página oficial con fallback a un
 * escudo) + wordmark en dos líneas. Reutilizado por Navbar y Footer.
 */

import { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { siteConfig } from '@/lib/constants';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  className?: string;
  id?: string;
}

export default function BrandLogo({ variant = 'light', className = '', id }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const isDark = variant === 'dark';

  return (
    <Link
      href="/"
      id={id}
      aria-label={siteConfig.legalName}
      className={`group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap sm:gap-3 ${className}`}
    >
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-600 shadow-md shadow-blue-600/25 ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-105 sm:h-10 sm:w-10">
        {failed ? (
          <ShieldCheck size={22} className="text-white" strokeWidth={2.2} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="https://graph.facebook.com/repreguerra.pe/picture?type=large"
            alt=""
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        )}
      </span>
      <span className="flex flex-col leading-[1.15]">
        <span
          className={`text-[10.5px] font-black tracking-[0.04em] sm:text-[13px] sm:tracking-[0.06em] ${
            isDark ? 'text-white' : 'text-slate-950'
          }`}
        >
          REPRESENTACIONES
        </span>
        <span className="text-[10.5px] font-black tracking-[0.04em] text-blue-600 sm:text-[13px] sm:tracking-[0.06em]">
          GUERRA S.A.C.
        </span>
      </span>
    </Link>
  );
}
