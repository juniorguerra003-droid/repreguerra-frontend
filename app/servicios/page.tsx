import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Wrench,
  DoorOpen,
  Phone,
  Fence,
  Plug,
  ClipboardList,
  ArrowRight,
  MessageCircle,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import FadeInSection from '@/components/FadeInSection';
import { siteConfig, buildWhatsAppUrl, QUOTE_TOPICS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Servicios',
  description:
    'Instalación y soporte técnico, videoporteros, sistemas telefónicos, cercos eléctricos y materiales eléctricos Legrand y BTicino en Lima.',
};

const SERVICES = [
  {
    icon: Wrench,
    title: 'Instalación y Soporte Técnico',
    desc: 'Instalación de equipos eléctricos, de seguridad y telecomunicaciones, con orientación técnica para su puesta en marcha.',
    topic: QUOTE_TOPICS[1],
    tone: 'bg-blue-50 text-blue-600',
  },
  {
    icon: DoorOpen,
    title: 'Videoporteros e Intercomunicadores',
    desc: 'Asesoría e implementación de sistemas de videoportero para viviendas, edificios y oficinas.',
    topic: QUOTE_TOPICS[2],
    tone: 'bg-sky-50 text-sky-600',
  },
  {
    icon: Phone,
    title: 'Sistemas Telefónicos',
    desc: 'Teléfonos y centrales para empresas: selección del equipo adecuado y asesoría de configuración.',
    topic: QUOTE_TOPICS[3],
    tone: 'bg-violet-50 text-violet-600',
  },
  {
    icon: Fence,
    title: 'Cercos Eléctricos y Seguridad',
    desc: 'Equipos de protección perimetral y seguridad para proyectos residenciales, comerciales e industriales.',
    topic: QUOTE_TOPICS[4],
    tone: 'bg-rose-50 text-rose-600',
  },
  {
    icon: Plug,
    title: 'Materiales Eléctricos',
    desc: 'Distribuidor Legrand y BTicino: interruptores, tableros, protecciones y accesorios para toda obra.',
    topic: QUOTE_TOPICS[5],
    tone: 'bg-amber-50 text-amber-600',
  },
  {
    icon: ClipboardList,
    title: 'Asesoría para Proyectos',
    desc: 'Cotizaciones por volumen y acompañamiento técnico para constructoras, instaladores y empresas.',
    topic: QUOTE_TOPICS[6],
    tone: 'bg-emerald-50 text-emerald-600',
  },
] as const;

const STEPS = [
  { title: 'Cuéntanos tu necesidad', desc: 'Escríbenos por WhatsApp o desde el formulario.' },
  { title: 'Te asesoramos', desc: 'Recomendamos los equipos adecuados para tu proyecto.' },
  { title: 'Cotización a medida', desc: 'Recibes precios claros, para compra individual o por volumen.' },
  { title: 'Compra y soporte', desc: 'Compras en tienda u online, con garantía y soporte técnico.' },
];

export default function ServiciosPage() {
  return (
    <main className="bg-[#f4f6fb]">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 2xl:max-w-[1440px]">
        <PageHeader
          crumb="Servicios"
          eyebrow="Servicios"
          title="Instalación y Soporte Técnico"
          description="Más que vender equipos: te acompañamos en la elección, instalación y soporte de tu proyecto eléctrico, de seguridad o de telecomunicaciones."
        >
          <a
            href={buildWhatsAppUrl('Hola Representaciones Guerra, quisiera información sobre sus servicios.')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:bg-emerald-600"
          >
            <MessageCircle size={17} /> Consultar por WhatsApp
          </a>
        </PageHeader>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map(({ icon: Icon, title, desc, topic, tone }, i) => (
            <FadeInSection key={title} delay={(i % 3) * 80}>
              <Link
                href={`/contacto?servicio=${encodeURIComponent(topic)}#cotizar`}
                className="bento-card bento-card-hover group flex h-full flex-col p-7"
              >
                <span className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${tone}`}>
                  <Icon size={26} />
                </span>
                <h2 className="text-lg font-extrabold tracking-tight text-slate-950">{title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">{desc}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 transition group-hover:gap-2.5">
                  Solicitar cotización <ArrowRight size={15} />
                </span>
              </Link>
            </FadeInSection>
          ))}
        </div>

        {/* Proceso */}
        <FadeInSection>
          <section className="bento-card mt-10 p-7 sm:p-10" aria-labelledby="proceso-title">
            <p className="eyebrow">Cómo trabajamos</p>
            <h2 id="proceso-title" className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
              De la consulta a tu proyecto en 4 pasos
            </h2>
            <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, i) => (
                <li key={step.title} className="relative">
                  <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-sm font-black text-white shadow-md shadow-blue-600/25">
                    {i + 1}
                  </span>
                  <h3 className="font-extrabold text-slate-950">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">{step.desc}</p>
                </li>
              ))}
            </ol>
          </section>
        </FadeInSection>

        <p className="mt-8 text-center text-sm text-slate-400">
          ¿Prefieres visitarnos? Estamos en {siteConfig.addressShort}.{' '}
          <Link href="/contacto" className="font-bold text-blue-600 hover:underline">
            Ver cómo llegar
          </Link>
        </p>
      </div>
    </main>
  );
}
