import React from 'react';

interface OrderTimelineProps {
  status: string; // 'PENDIENTE', 'PROCESANDO', 'ENVIADO', 'COMPLETADO', 'CANCELADO'
}

const STEPS = [
  { code: '01', label: 'Pedido recibido', detail: 'Orden registrada' },
  { code: '02', label: 'En preparación', detail: 'Validación y empaque' },
  { code: '03', label: 'En tránsito', detail: 'Despachado de Jr. Pachitea' },
  { code: '04', label: 'Entregado', detail: 'Recepción completada' },
] as const;

export default function OrderTimeline({ status }: OrderTimelineProps) {
  if (status === 'CANCELADO') {
    return (
      <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 px-4 py-3 text-xs">
        <span className="font-bold uppercase tracking-wider text-rose-800">Orden cancelada</span>
        <span className="mx-2 text-rose-300">|</span>
        <span className="text-rose-700">Este pedido fue anulado y no continúa en despacho.</span>
      </div>
    );
  }

  let activeIndex = 0;
  if (status === 'PROCESANDO') activeIndex = 1;
  if (status === 'ENVIADO') activeIndex = 2;
  if (status === 'COMPLETADO') activeIndex = 3;

  return (
    <div className="py-2">
      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:gap-0">
        {STEPS.map((step, index) => {
          const isPast = index < activeIndex;
          const isCurrent = index === activeIndex;
          const isActiveOrPast = index <= activeIndex;
          const isLast = index === STEPS.length - 1;

          return (
            <li key={step.code} className="relative flex sm:flex-col items-start gap-3 sm:gap-2.5">
              {/* Línea conectora horizontal en desktop */}
              {!isLast && (
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute top-3.5 left-7 right-2 h-[2px] bg-slate-200"
                >
                  <div
                    className={`h-full bg-blue-600 transition-all duration-500 ${
                      isPast ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>
              )}

              {/* Nodo geométrico */}
              <div
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-mono font-bold transition-all ${
                  isCurrent
                    ? 'bg-blue-600 text-white ring-4 ring-blue-600/15'
                    : isPast
                      ? 'bg-[#0B1E59] text-white'
                      : 'border border-slate-300 bg-white text-slate-400'
                }`}
              >
                {step.code}
              </div>

              {/* Texto del paso */}
              <div className="sm:pr-4">
                <p
                  className={`text-xs font-bold tracking-tight ${
                    isActiveOrPast ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    isCurrent ? 'font-semibold text-blue-700' : 'text-slate-400'
                  }`}
                >
                  {isCurrent ? 'Etapa actual' : step.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
