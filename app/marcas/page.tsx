import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Tags } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import FadeInSection from '@/components/FadeInSection';
import { siteConfig } from '@/lib/constants';
import { fetchMarcas, fetchProductos } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Marcas',
  description: `Marcas que distribuimos en ${siteConfig.name}: Legrand, BTicino y más. Equipos eléctricos, telecomunicaciones y seguridad.`,
};

export const revalidate = 60;

export default async function MarcasPage() {
  const [marcas, productos] = await Promise.all([fetchMarcas(), fetchProductos()]);

  const counts = new Map<string, number>();
  productos.forEach((p) => p.brandId && counts.set(p.brandId, (counts.get(p.brandId) ?? 0) + 1));

  return (
    <main className="bg-[#f4f6fb]">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 2xl:max-w-[1440px]">
        <PageHeader
          crumb="Marcas"
          eyebrow="Distribuidor autorizado"
          title="Marcas que respaldan tu proyecto"
          description="Trabajamos con fabricantes reconocidos para ofrecer equipos confiables, con garantía y soporte."
        />

        {marcas.length === 0 ? (
          <div className="bento-card flex flex-col items-center px-6 py-16 text-center">
            <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-400">
              <Tags size={28} />
            </span>
            <h2 className="text-lg font-extrabold text-slate-950">Pronto verás nuestras marcas aquí</h2>
            <p className="mt-1 text-sm text-slate-500">Mientras tanto, explora todo el catálogo.</p>
            <Link
              href="/catalogo"
              className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              Ver catálogo
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {marcas.map((marca, i) => {
              const total = counts.get(marca.id) ?? 0;
              return (
                <FadeInSection key={marca.id} delay={(i % 4) * 70}>
                  <Link
                    href={`/catalogo?marca=${marca.id}`}
                    className="bento-card bento-card-hover group flex h-full flex-col p-6"
                  >
                    <div className="flex h-32 items-center justify-center rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100/60 p-5">
                      {marca.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={marca.logo_url}
                          alt={marca.nombre}
                          loading="lazy"
                          className="max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <span className="text-2xl font-black italic tracking-tight text-slate-400 transition-colors group-hover:text-blue-600">
                          {marca.nombre}
                        </span>
                      )}
                    </div>
                    <div className="mt-5 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-extrabold text-slate-950">{marca.nombre}</h2>
                        <p className="text-xs font-semibold text-slate-400">
                          {total} {total === 1 ? 'producto' : 'productos'}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition group-hover:bg-blue-600 group-hover:text-white">
                        <ArrowUpRight size={16} />
                      </span>
                    </div>
                  </Link>
                </FadeInSection>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
