import type { Metadata } from 'next';
import MisPedidosView from '@/components/MisPedidosView';

export const metadata: Metadata = {
  title: 'Mis Pedidos',
  description: 'Consulta el historial, seguimiento y comprobantes PDF de tus pedidos en Representaciones Guerra.',
};

export default function MisPedidosPage() {
  return (
    <main className="relative flex-1 overflow-hidden bg-gradient-to-b from-[#e8f0fe] via-[#f1f5fc] to-[#edf2fa]">
      {/* Textura arquitectónica sutil + halos corporativos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-55 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:22px_22px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-80 w-[34rem] -translate-x-1/2 rounded-full bg-blue-500/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-48 right-0 h-72 w-96 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <div className="relative z-10">
        <MisPedidosView />
      </div>
    </main>
  );
}
