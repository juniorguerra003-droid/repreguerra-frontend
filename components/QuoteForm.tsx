'use client';

/**
 * components/QuoteForm.tsx
 *
 * Formulario "Solicita tu cotización". No requiere backend: arma el mensaje
 * y abre WhatsApp (wa.me) con el número elegido.
 */

import { useState } from 'react';
import type { FormEvent } from 'react';
import { MessageCircle, CheckCircle2, Send } from 'lucide-react';
import { siteConfig, buildWhatsAppUrl, formatPhone, QUOTE_TOPICS } from '@/lib/constants';

interface QuoteFormProps {
  defaultTopic?: string;
}

const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10';

export default function QuoteForm({ defaultTopic }: QuoteFormProps) {
  const initialTopic = QUOTE_TOPICS.find((t) => t === defaultTopic) ?? QUOTE_TOPICS[0];

  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [tema, setTema] = useState<string>(initialTopic);
  const [mensaje, setMensaje] = useState('');
  const [numero, setNumero] = useState(siteConfig.whatsappNumbers[0].number);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = [
      `Hola ${siteConfig.name}, quisiera solicitar una cotización.`,
      '',
      `*Nombre:* ${nombre.trim()}`,
      `*Contacto:* ${contacto.trim()}`,
      `*Tema:* ${tema}`,
      `*Detalle:* ${mensaje.trim()}`,
    ].join('\n');

    window.open(buildWhatsAppUrl(text, numero), '_blank', 'noopener,noreferrer');
    setSent(true);
  };

  const reset = () => {
    setNombre('');
    setContacto('');
    setMensaje('');
    setTema(initialTopic);
    setSent(false);
  };

  if (sent) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center text-center" role="status">
        <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
          <CheckCircle2 size={32} />
        </span>
        <h3 className="text-xl font-extrabold text-slate-950">¡Casi listo!</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
          Abrimos WhatsApp con tu mensaje. Solo presiona <strong>Enviar</strong> y un asesor te responderá a la brevedad.
        </p>
        <button
          onClick={reset}
          className="mt-6 rounded-full border border-slate-200 bg-white px-6 py-2.5 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:text-blue-700"
        >
          Enviar otra consulta
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="quote-nombre" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
            Nombre completo
          </label>
          <input
            id="quote-nombre"
            required
            minLength={3}
            autoComplete="name"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Escribe tu nombre"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="quote-contacto" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
            Teléfono o correo
          </label>
          <input
            id="quote-contacto"
            required
            autoComplete="tel"
            value={contacto}
            onChange={(e) => setContacto(e.target.value)}
            placeholder="Celular o email"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="quote-tema" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          ¿Qué necesitas?
        </label>
        <select id="quote-tema" value={tema} onChange={(e) => setTema(e.target.value)} className={inputClass}>
          {QUOTE_TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="quote-mensaje" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Detalle de tu mensaje
        </label>
        <textarea
          id="quote-mensaje"
          required
          minLength={10}
          rows={4}
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          placeholder="Cuéntanos qué productos o servicio necesitas, cantidades, tipo de proyecto…"
          className={`${inputClass} resize-none`}
        />
      </div>

      <div>
        <label htmlFor="quote-numero" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Enviar a
        </label>
        <select id="quote-numero" value={numero} onChange={(e) => setNumero(e.target.value)} className={inputClass}>
          {siteConfig.whatsappNumbers.map((w) => (
            <option key={w.number} value={w.number}>
              {w.label} · {formatPhone(w.number)}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className="group flex w-full items-center justify-center gap-2.5 rounded-2xl bg-blue-600 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700"
      >
        <MessageCircle size={18} />
        Enviar por WhatsApp
        <Send size={15} className="transition-transform group-hover:translate-x-1" />
      </button>
      <p className="text-center text-[11px] text-slate-400">
        Al enviar se abrirá WhatsApp con tu mensaje listo. No almacenamos tus datos en este formulario.
      </p>
    </form>
  );
}
