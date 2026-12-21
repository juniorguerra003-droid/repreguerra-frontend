/**
 * components/PageHeader.tsx
 *
 * Cabecera compartida de las páginas internas (Nosotros, Servicios, Contacto, Marcas).
 */

import Link from 'next/link';
import type { ReactNode } from 'react';

interface PageHeaderProps {
  /** Nombre de la página para las migas de pan. */
  crumb: string;
  eyebrow: string;
  title: ReactNode;
  description?: string;
  children?: ReactNode;
}

export default function PageHeader({ crumb, eyebrow, title, description, children }: PageHeaderProps) {
  return (
    <header className="animate-fade-up mb-8 flex flex-col gap-6 px-1 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        <nav aria-label="Migas de pan" className="mb-4 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
          <Link href="/" className="transition hover:text-blue-600">
            Inicio
          </Link>
          <span>/</span>
          <span className="text-slate-600">{crumb}</span>
        </nav>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">{title}</h1>
        {description && <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-500">{description}</p>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </header>
  );
}
