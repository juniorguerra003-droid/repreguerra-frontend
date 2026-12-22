/**
 * components/BrandMarquee.tsx
 *
 * Franja "Distribuidor Autorizado" con los logos de las marcas en pasarela
 * continua hacia la derecha (Server Component, animación CSS pura).
 */

import Link from 'next/link';
import type { Marca } from '@/types/store';

interface BrandMarqueeProps {
  marcas: Marca[];
}

function BrandItem({ marca }: { marca: Marca }) {
  return (
    <Link
      href={`/catalogo?marca=${marca.id}`}
      title={marca.nombre}
      className="group flex h-16 w-44 shrink-0 items-center justify-center overflow-hidden px-3 sm:h-[72px] sm:w-52"
    >
      {marca.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={marca.logo_url}
          alt={marca.nombre}
          loading="lazy"
          className="h-full w-full scale-[1.3] object-contain opacity-80 mix-blend-multiply grayscale transition duration-300 group-hover:scale-[1.38] group-hover:opacity-100 group-hover:grayscale-0"
        />
      ) : (
        <span className="truncate text-xl font-black italic tracking-tight text-slate-400 transition-colors group-hover:text-blue-600">
          {marca.nombre}
        </span>
      )}
    </Link>
  );
}

export default function BrandMarquee({ marcas }: BrandMarqueeProps) {
  if (!marcas || marcas.length === 0) return null;

  // Repetimos lo suficiente por mitad para llenar todo el ancho en pantallas grandes
  const repeats = Math.max(2, Math.ceil(7 / marcas.length));
  const half = Array.from({ length: repeats }).flatMap(() => marcas);

  return (
    <section className="bento-card flex flex-col items-stretch gap-3 px-5 py-3.5 sm:px-7 md:flex-row md:items-center md:gap-8">
      <h2 className="shrink-0 text-sm font-extrabold text-slate-900 md:border-r md:border-slate-200 md:pr-8">
        Distribuidor Autorizado
      </h2>

      <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
        <div className="animate-brand-scroll flex w-max hover:[animation-play-state:paused]">
          {[...half, ...half].map((m, i) => (
            <BrandItem key={`${m.id}-${i}`} marca={m} />
          ))}
        </div>
      </div>
    </section>
  );
}
