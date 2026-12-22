import type { Metadata } from 'next';
import { MapPin, Clock, Mail, Phone } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import QuoteForm from '@/components/QuoteForm';
import { siteConfig, formatPhone, buildWhatsAppUrl } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Contacto y Cotizaciones',
  description: `Solicita tu cotización a ${siteConfig.legalName}. ${siteConfig.addressShort}. Atención por WhatsApp y en tienda.`,
};

export default async function ContactoPage({
  searchParams,
}: {
  searchParams: Promise<{ servicio?: string }>;
}) {
  const { servicio } = await searchParams;

  return (
    <main className="bg-[#f4f6fb]">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 2xl:max-w-[1440px]">
        <PageHeader
          crumb="Contacto"
          eyebrow="Contacto"
          title="Hablemos de tu proyecto"
          description="Solicita tu cotización o visítanos en nuestra tienda. Respondemos por WhatsApp en horario de atención."
        />

        <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr]">
          {/* Formulario */}
          <section id="cotizar" className="bento-card scroll-mt-36 p-7 sm:p-9" aria-labelledby="cotizar-title">
            <h2 id="cotizar-title" className="text-xl font-extrabold tracking-tight text-slate-950">
              Solicita tu Cotización
            </h2>
            <p className="mb-6 mt-1 text-sm text-slate-500">Completa el formulario y te escribimos por WhatsApp.</p>
            <QuoteForm defaultTopic={servicio} />
          </section>

          {/* Mapa + datos */}
          <div className="flex flex-col gap-5">
            <div className="bento-card relative z-0 min-h-[300px] flex-1 overflow-hidden">
              <iframe
                src={siteConfig.mapsUrl}
                title="Ubicación de Representaciones Guerra"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>

            <div className="bento-card grid gap-5 p-6 sm:grid-cols-2">
              <div className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <MapPin size={18} />
                </span>
                <div className="text-sm">
                  <h3 className="font-extrabold text-slate-950">Dirección</h3>
                  <p className="mt-0.5 text-slate-500">{siteConfig.address}</p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Clock size={18} />
                </span>
                <div className="text-sm">
                  <h3 className="font-extrabold text-slate-950">Horario</h3>
                  <ul className="mt-0.5 space-y-0.5 text-slate-500">
                    {siteConfig.hours.map((h) => (
                      <li key={h.days}>
                        <span className="font-semibold text-slate-700">{h.days}:</span> {h.time}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Phone size={18} />
                </span>
                <div className="text-sm">
                  <h3 className="font-extrabold text-slate-950">WhatsApp</h3>
                  <ul className="mt-0.5 space-y-0.5">
                    {siteConfig.whatsappNumbers.map((w) => (
                      <li key={w.number}>
                        <a
                          href={buildWhatsAppUrl('Hola Representaciones Guerra, quisiera hacer una consulta.', w.number)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-slate-600 transition hover:text-emerald-600"
                        >
                          {formatPhone(w.number)}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Mail size={18} />
                </span>
                <div className="min-w-0 text-sm">
                  <h3 className="font-extrabold text-slate-950">Correo</h3>
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="mt-0.5 block break-all font-semibold text-blue-600 hover:underline"
                  >
                    {siteConfig.email}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
