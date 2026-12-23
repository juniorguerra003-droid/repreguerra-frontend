import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Flame, ShieldCheck, Truck, Headphones } from 'lucide-react';
import HeroCarousel from '@/components/HeroCarousel';
import BrandMarquee from '@/components/BrandMarquee';
import HomeHero from '@/components/HomeHero';
import BentoCategories from '@/components/BentoCategories';
import StoreLocationSection from '@/components/StoreLocationSection';
import ProductCard from '@/components/ProductCard';
import FadeInSection from '@/components/FadeInSection';
import { siteConfig } from '@/lib/constants';
import { fetchBanners, fetchCategorias, fetchMarcas, fetchProductos } from '@/lib/api';

export const metadata: Metadata = {
  title: `${siteConfig.name} – Tienda Oficial | Inicio`,
  description: `${siteConfig.tagline}. Distribuidor autorizado Legrand y BTicino en Lima, Perú.`,
};

export const revalidate = 60;

const VALUE_PROPS = [
  {
    icon: ShieldCheck,
    title: 'Garantía Real',
    desc: 'Todos nuestros productos cuentan con garantía de fábrica y soporte post-venta. Tu compra está protegida.',
    tone: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Truck,
    title: 'Envíos a Todo el País',
    desc: 'Hacemos envíos a Lima y provincias a través de nuestras alianzas logísticas de confianza.',
    tone: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: Headphones,
    title: 'Asesoría Especializada',
    desc: 'Te ayudamos a elegir el equipo correcto para tu proyecto, antes y después de tu compra.',
    tone: 'bg-violet-50 text-violet-600',
  },
] as const;

export default async function LandingPage() {
  const [banners, productos, categorias, marcas] = await Promise.all([
    fetchBanners(),
    fetchProductos(),
    fetchCategorias(),
    fetchMarcas(),
  ]);

  const disponibles = productos.filter((p) => p.stock > 0);
  const ofertas = disponibles.filter((p) => p.enOferta && p.precioOferta).slice(0, 4);

  return (
    <main className="relative z-0 bg-[#f4f6fb]">
      {/* 1. Hero principal (de borde a borde) */}
      <HomeHero />

      {/* 2. Banners administrables (de borde a borde, solo si hay activos) */}
      {banners.length > 0 && <HeroCarousel banners={banners} />}

      <div className="mx-auto max-w-7xl space-y-5 px-4 pb-20 pt-6 sm:px-6 2xl:max-w-[1440px]">

        {/* 3. Distribuidor autorizado */}
        <FadeInSection>
          <BrandMarquee marcas={marcas} />
        </FadeInSection>

        {/* 4. Bento de categorías */}
        <div className="pt-6">
          <FadeInSection>
            <BentoCategories categorias={categorias} productos={productos} />
          </FadeInSection>
        </div>

        {/* 5. Ofertas */}
        {ofertas.length > 0 && (
          <FadeInSection>
            <section className="pt-8" aria-labelledby="ofertas-title">
              <div className="mb-5 flex items-end justify-between gap-4 px-1">
                <div>
                  <p className="eyebrow !text-red-600">
                    <Flame size={13} /> Por tiempo limitado
                  </p>
                  <h2 id="ofertas-title" className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                    Ofertas destacadas
                  </h2>
                </div>
                <Link
                  href="/catalogo?ofertas=true"
                  className="group flex items-center gap-1.5 text-sm font-bold text-blue-600 transition hover:text-blue-800"
                >
                  Ver todas
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {ofertas.map((producto) => (
                  <ProductCard key={producto.id} producto={producto} />
                ))}
              </div>
            </section>
          </FadeInSection>
        )}

        {/* 6. Propuesta de valor */}
        <FadeInSection>
          <section className="grid grid-cols-1 gap-4 pt-8 md:grid-cols-3" aria-label="Por qué elegirnos">
            {VALUE_PROPS.map(({ icon: Icon, title, desc, tone }) => (
              <article key={title} className="bento-card flex gap-4 p-6">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
                  <Icon size={22} />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{desc}</p>
                </div>
              </article>
            ))}
          </section>
        </FadeInSection>

        {/* 7. Visítanos (mapa antes del Footer) */}
        <FadeInSection>
          <StoreLocationSection />
        </FadeInSection>
      </div>
    </main>
  );
}
