import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Award,
  Handshake,
  ShieldCheck,
  Headphones,
  Truck,
  Users,
  MapPin,
  ArrowRight,
  Store,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import FadeInSection from '@/components/FadeInSection';
import { siteConfig, getYearsOfExperience } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Nosotros',
  description: `Conoce a ${siteConfig.legalName}: distribuidor Legrand y BTicino en Lima desde ${siteConfig.foundedYear}. Equipos eléctricos, telecomunicaciones y seguridad.`,
};

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Garantía real',
    desc: 'Productos con garantía de fábrica y soporte post-venta.',
    tone: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Headphones,
    title: 'Asesoría técnica',
    desc: 'Te ayudamos a elegir el equipo correcto para tu proyecto.',
    tone: 'bg-violet-50 text-violet-600',
  },
  {
    icon: Truck,
    title: 'Envíos a todo el Perú',
    desc: 'Despachamos a Lima y provincias con aliados logísticos de confianza.',
    tone: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: Users,
    title: 'Mayorista y minorista',
    desc: 'Atendemos desde compras individuales hasta grandes proyectos.',
    tone: 'bg-amber-50 text-amber-600',
  },
] as const;

export default function NosotrosPage() {
  const years = getYearsOfExperience();

  const stats = [
    { icon: Award, value: `${years}+`, label: 'Años de trayectoria' },
    { icon: Users, value: 'Mayorista', label: 'y minorista' },
    { icon: Handshake, value: 'Legrand', label: '& BTicino' },
  ];

  return (
    <main className="bg-[#f4f6fb]">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 2xl:max-w-[1440px]">
        <PageHeader
          crumb="Nosotros"
          eyebrow="Sobre nosotros"
          title={
            <>
              Nuestra Historia <span className="text-blue-600">· Desde {siteConfig.foundedYear}</span>
            </>
          }
        />

        {/* Historia + Sede */}
        <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
          <FadeInSection>
            <article className="bento-card flex h-full flex-col p-7 sm:p-10">
              <div className="space-y-4 text-[15px] leading-relaxed text-slate-600">
                <p>
                  <strong className="text-slate-950">{siteConfig.legalName}</strong> atiende desde{' '}
                  {siteConfig.foundedYear} en el corazón de Lima, en el Jr. Pachitea, con una misión clara: acercar
                  equipos eléctricos, de telecomunicaciones y seguridad de calidad a instaladores, empresas y hogares.
                </p>
                <p>
                  Hoy somos distribuidores de <strong className="text-slate-950">Legrand y BTicino</strong> y trabajamos
                  con marcas reconocidas para ofrecer soluciones completas: videoporteros e intercomunicadores,
                  materiales eléctricos, centrales y teléfonos, cercos eléctricos y mucho más.
                </p>
                <p>
                  Atendemos tanto a clientes mayoristas como minoristas, con asesoría técnica antes y después de la
                  compra, garantía real y envíos a todo el Perú.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {stats.map(({ icon: Icon, value, label }) => (
                  <div key={label + value} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <Icon size={18} className="mb-3 text-blue-600" />
                    <p className="text-2xl font-black tracking-tight text-slate-950">{value}</p>
                    <p className="text-xs font-semibold text-slate-500">{label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/catalogo"
                  className="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700"
                >
                  Ver catálogo <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/contacto"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-800 transition hover:border-blue-200 hover:text-blue-700"
                >
                  Contáctanos
                </Link>
              </div>
            </article>
          </FadeInSection>

          <FadeInSection delay={100}>
            <aside className="bento-card flex h-full min-h-[420px] flex-col overflow-hidden">
              <div className="relative z-0 flex-1">
                <iframe
                  src={siteConfig.mapsUrl}
                  title="Ubicación de Representaciones Guerra"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="absolute inset-0 h-full w-full border-0 grayscale transition duration-700 hover:grayscale-0"
                />
              </div>
              <div className="flex items-start gap-4 border-t border-slate-100 p-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Store size={20} />
                </span>
                <div>
                  <h2 className="font-extrabold text-slate-950">Visítanos en nuestra tienda</h2>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
                    <MapPin size={14} className="mt-0.5 shrink-0" /> {siteConfig.address}
                  </p>
                </div>
              </div>
            </aside>
          </FadeInSection>
        </div>

        {/* Valores */}
        <FadeInSection>
          <section className="pt-12" aria-labelledby="valores-title">
            <div className="mb-5 px-1">
              <p className="eyebrow">Lo que nos define</p>
              <h2 id="valores-title" className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                Compromiso con cada proyecto
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map(({ icon: Icon, title, desc, tone }) => (
                <article key={title} className="bento-card bento-card-hover p-6">
                  <span className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
                    <Icon size={22} />
                  </span>
                  <h3 className="font-extrabold text-slate-950">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{desc}</p>
                </article>
              ))}
            </div>
          </section>
        </FadeInSection>
      </div>
    </main>
  );
}
