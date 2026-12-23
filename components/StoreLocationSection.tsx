/**
 * components/StoreLocationSection.tsx
 *
 * Sección dedicada "Visítanos en Sede Central" ubicada antes del Footer.
 * Muestra datos de tienda, horarios y botones a la izquierda, y un mapa amplio
 * a todo color a la derecha para evitar controles amontonados.
 */

import Link from 'next/link';
import { Award, Clock, MapPin, MessageCircle, Navigation, Phone, ArrowRight } from 'lucide-react';
import { siteConfig, buildWhatsAppUrl, formatPhone, getYearsOfExperience } from '@/lib/constants';

const GOOGLE_MAPS_DIRECT_URL =
  'https://www.google.com/maps/search/?api=1&query=Representaciones+Guerra+S.A.C.+Jr.+Pachitea+373+Lima';

export default function StoreLocationSection() {
  const years = getYearsOfExperience();

  return (
    <section className="pt-8" aria-labelledby="visitanos-title">
      <div className="mb-5 flex items-end justify-between gap-4 px-1">
        <div>
          <p className="eyebrow">Nuestra tienda</p>
          <h2 id="visitanos-title" className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
            Visítanos en Sede Central
          </h2>
        </div>
        <Link
          href="/contacto"
          className="group hidden items-center gap-1.5 text-sm font-bold text-blue-600 transition hover:text-blue-800 sm:flex"
        >
          Ir a contacto
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="bento-card grid overflow-hidden lg:grid-cols-[0.9fr_1.1fr]">
        {/* Información */}
        <div className="flex flex-col justify-between gap-7 p-6 sm:p-9">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700">
              <Award size={14} /> Atención mayorista y minorista · {years}+ años
            </span>

            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <MapPin size={20} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-950">Dirección Principal</h3>
                  <p className="mt-0.5 text-sm text-slate-600">{siteConfig.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <Clock size={20} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-950">Horario de Atención</h3>
                  <ul className="mt-1 space-y-0.5 text-sm text-slate-600">
                    {siteConfig.hours.map((h) => (
                      <li key={h.days}>
                        <strong className="font-semibold text-slate-800">{h.days}:</strong> {h.time}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <Phone size={20} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-950">Atención Directa</h3>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {formatPhone(siteConfig.whatsappNumbers[0].number)} ·{' '}
                    <a href={`mailto:${siteConfig.email}`} className="font-semibold text-blue-600 hover:underline">
                      {siteConfig.email}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row">
            <a
              href={GOOGLE_MAPS_DIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700"
            >
              <Navigation size={15} /> Abrir en Google Maps
            </a>
            <a
              href={buildWhatsAppUrl('Hola Representaciones Guerra, quisiera indicaciones para visitar la tienda.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:border-emerald-300 hover:text-emerald-700"
            >
              <MessageCircle size={15} /> Escribir por WhatsApp
            </a>
          </div>
        </div>

        {/* Mapa amplio */}
        <div className="relative z-0 min-h-[320px] bg-slate-100 lg:min-h-[420px]">
          <iframe
            src={siteConfig.mapsUrl}
            title="Ubicación de Representaciones Guerra S.A.C."
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      </div>
    </section>
  );
}
