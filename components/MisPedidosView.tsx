'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import OrderTimeline from '@/components/OrderTimeline';

// ─────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────

interface OrderItem {
  id: string;
  cantidad: number;
  precio_unitario: string;
  product: {
    nombre: string;
    sku: string;
    imagen_url: string | null;
  };
}

interface Payment {
  metodo_pago: string;
  estado_pago: string;
  comprobante_url: string | null;
}

interface Order {
  id: string;
  total: string;
  estado_pedido: string;
  direccion_envio: string;
  createdAt: string;
  orderItems: OrderItem[];
  payment: Payment | null;
  invoice?: {
    tipo: string;
    numeroCompleto: string;
  } | null;
}

type OrderStatus =
  | 'PENDIENTE'
  | 'PROCESANDO'
  | 'ENVIADO'
  | 'COMPLETADO'
  | 'CANCELADO';

type FilterTab = 'TODOS' | 'EN_CURSO' | 'COMPLETADOS';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

// ─────────────────────────────────────────────
// Estado tipográfico limpio (sin iconos genéricos)
// ─────────────────────────────────────────────

const STATUS_STYLE: Record<
  OrderStatus,
  { label: string; dot: string; pill: string }
> = {
  PENDIENTE: {
    label: 'Pendiente de validación',
    dot: 'bg-amber-500',
    pill: 'bg-amber-50/90 text-amber-900 border-amber-200/80',
  },
  PROCESANDO: {
    label: 'En preparación',
    dot: 'bg-blue-600',
    pill: 'bg-blue-50/90 text-blue-900 border-blue-200/80',
  },
  ENVIADO: {
    label: 'En tránsito',
    dot: 'bg-indigo-600',
    pill: 'bg-indigo-50/90 text-indigo-900 border-indigo-200/80',
  },
  COMPLETADO: {
    label: 'Entregado',
    dot: 'bg-emerald-600',
    pill: 'bg-emerald-50/90 text-emerald-900 border-emerald-200/80',
  },
  CANCELADO: {
    label: 'Cancelado',
    dot: 'bg-rose-500',
    pill: 'bg-rose-50/90 text-rose-900 border-rose-200/80',
  },
};

function StatusPill({ status }: { status: string }) {
  const cfg = STATUS_STYLE[status as OrderStatus] ?? {
    label: status,
    dot: 'bg-slate-400',
    pill: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-tight ${cfg.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─────────────────────────────────────────────
// Tarjeta comercial de pedido
// ─────────────────────────────────────────────

function OrderCard({ order, token }: { order: Order; token: string | null }) {
  const [expanded, setExpanded] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const total = parseFloat(order.total);
  const shortId = order.id.slice(0, 8).toUpperCase();
  const fecha = new Date(order.createdAt).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const firstItem = order.orderItems[0];
  const extraCount = Math.max(0, order.orderItems.length - 1);
  const totalUnits = order.orderItems.reduce((acc, it) => acc + it.cantidad, 0);

  const handleOpenPdf = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!token) return;
    setDownloadingPdf(true);
    try {
      const res = await fetch(`${API_BASE}/api/orders/${order.id}/invoice/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03),0_12px_28px_-18px_rgba(15,23,42,0.12)] transition-colors hover:border-slate-300">
      {/* Cabecera técnica tipo orden de compra */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/75 px-5 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
              N° Orden
            </p>
            <p className="font-mono text-xs font-extrabold text-slate-900">#{shortId}</p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
              Fecha
            </p>
            <p className="text-xs font-semibold text-slate-700">{fecha}</p>
          </div>

          {order.payment?.metodo_pago && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                Medio de pago
              </p>
              <p className="text-xs font-semibold text-slate-700">{order.payment.metodo_pago}</p>
            </div>
          )}

          {order.invoice && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                Comprobante
              </p>
              <p className="font-mono text-xs font-bold text-[#0B1E59]">
                {order.invoice.numeroCompleto}
              </p>
            </div>
          )}
        </div>

        <StatusPill status={order.estado_pedido} />
      </div>

      {/* Cuerpo principal con foto real del producto comprado */}
      <div
        onClick={() => setExpanded(!expanded)}
        className="cursor-pointer px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative h-16 w-16 shrink-0 rounded-xl border border-slate-200/80 bg-[#f8fafc] p-2 flex items-center justify-center">
            {firstItem?.product?.imagen_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={firstItem.product.imagen_url}
                alt={firstItem.product.nombre}
                className="h-full w-full object-contain mix-blend-multiply"
              />
            ) : (
              <span className="font-mono text-xs font-black tracking-tighter text-slate-300">
                RG
              </span>
            )}
            {extraCount > 0 && (
              <span className="absolute -bottom-1.5 -right-1.5 rounded-md bg-[#0B1E59] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                +{extraCount}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm sm:text-[15px] font-bold text-slate-900">
              {firstItem?.product?.nombre || `Pedido #${shortId}`}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 truncate">
              {extraCount > 0
                ? `y ${extraCount} producto${extraCount > 1 ? 's' : ''} adicional${extraCount > 1 ? 'es' : ''} · ${totalUnits} unidades en total`
                : `${totalUnits} unidad${totalUnits !== 1 ? 'es' : ''}${
                    firstItem?.product?.sku ? ` · SKU ${firstItem.product.sku}` : ''
                  }`}
            </p>
            <p className="mt-1 text-xs text-slate-400 truncate">
              Entrega: <span className="text-slate-600">{order.direccion_envio}</span>
            </p>
          </div>
        </div>

        {/* Importe y acciones limpias */}
        <div className="flex items-center justify-between sm:justify-end gap-5 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0 shrink-0">
          <div className="sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
              Importe total
            </p>
            <p className="text-base sm:text-lg font-black text-slate-950 tabular-nums">
              S/ {total.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {order.estado_pedido !== 'CANCELADO' && (
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleOpenPdf}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-blue-300 hover:text-blue-700 disabled:opacity-50 cursor-pointer"
              >
                {downloadingPdf ? 'Abriendo...' : 'PDF'}
                <ArrowUpRight size={13} />
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
              }}
              aria-expanded={expanded}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 px-3.5 py-2 text-xs font-bold text-slate-700 transition cursor-pointer"
            >
              <span>{expanded ? 'Ocultar' : 'Detalle'}</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Panel desplegable de trazabilidad y desglose */}
      {expanded && (
        <div className="border-t border-slate-100 bg-[#fafbfd] px-5 py-5 sm:px-6 space-y-5">
          {/* Progreso del despacho */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:px-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
                Estado del despacho
              </p>
              {order.estado_pedido !== 'CANCELADO' && (
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleOpenPdf}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  {downloadingPdf
                    ? 'Generando documento...'
                    : order.invoice
                      ? `Descargar comprobante ${order.invoice.numeroCompleto} (PDF)`
                      : 'Descargar comprobante electrónico (PDF)'}
                  <ArrowUpRight size={13} />
                </button>
              )}
            </div>
            <OrderTimeline status={order.estado_pedido} />
          </div>

          {/* Desglose de artículos y dirección */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8 rounded-xl border border-slate-200/80 bg-white divide-y divide-slate-100">
              {order.orderItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 p-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-11 w-11 shrink-0 rounded-lg border border-slate-100 bg-slate-50 p-1 flex items-center justify-center">
                      {item.product.imagen_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.product.imagen_url}
                          alt={item.product.nombre}
                          className="h-full w-full object-contain mix-blend-multiply"
                        />
                      ) : (
                        <span className="font-mono text-[10px] font-bold text-slate-300">RG</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.product.nombre}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        SKU {item.product.sku} · {item.cantidad} x S/{' '}
                        {parseFloat(item.precio_unitario).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                    S/{' '}
                    {(parseFloat(item.precio_unitario) * item.cantidad).toLocaleString('es-PE', {
                      minimumFractionDigits: 2,
                    })}
                  </p>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200/80 bg-white p-4 flex flex-col justify-between gap-3 text-xs">
              <div className="space-y-2.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                    Dirección de entrega
                  </p>
                  <p className="mt-1 font-semibold text-slate-800 leading-relaxed">
                    {order.direccion_envio}
                  </p>
                </div>

                {order.payment && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                      Información de pago
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {order.payment.metodo_pago} · {order.payment.estado_pago}
                    </p>
                  </div>
                )}
              </div>

              {order.payment?.comprobante_url && (
                <a
                  href={order.payment.comprobante_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-blue-700 hover:text-blue-900 pt-2 border-t border-slate-100"
                >
                  Ver constancia de pago enviada <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

// ─────────────────────────────────────────────
// Vista principal: MisPedidosView
// ─────────────────────────────────────────────

export default function MisPedidosView() {
  const { token, isHydrated } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>('TODOS');

  async function fetchOrders() {
    setLoading(true);
    setError(null);
    try {
      if (!token) {
        setError('Inicia sesión con tu cuenta para consultar tus compras y comprobantes.');
        return;
      }

      const res = await fetch(`${API_BASE}/api/orders/my-orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (res.status === 401 || res.status === 403) {
          setError('Tu sesión expiró. Vuelve a ingresar para ver tus pedidos.');
        } else {
          setError(data.message ?? 'No pudimos cargar tus pedidos en este momento.');
        }
        return;
      }

      setOrders(data.data);
    } catch {
      setError('No pudimos conectar con el servidor. Verifica tu conexión.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isHydrated) fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, token]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-12 pb-24 space-y-4">
        <div className="h-6 w-40 rounded bg-slate-200/70 animate-pulse" />
        <div className="h-10 w-64 rounded bg-slate-200/70 animate-pulse mb-8" />
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-32 rounded-2xl border border-slate-200/80 bg-white/80 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[58vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="inline-flex items-center gap-2.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-blue-700">
            <span className="h-[2px] w-5 rounded-full bg-blue-600" />
            Mi cuenta
          </p>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-950">
            Consulta tus pedidos
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{error}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/catalogo"
              className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-700 transition"
            >
              Explorar catálogo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const enCursoOrders = orders.filter((o) =>
    ['PENDIENTE', 'PROCESANDO', 'ENVIADO'].includes(o.estado_pedido)
  );
  const completadosOrders = orders.filter((o) => o.estado_pedido === 'COMPLETADO');

  const visibleOrders =
    filter === 'EN_CURSO'
      ? enCursoOrders
      : filter === 'COMPLETADOS'
        ? completadosOrders
        : orders;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-10 pb-24">
      {/* Cabecera editorial (mismo lenguaje que HomeHero, sin iconos genéricos) */}
      <header className="mb-8 flex flex-col gap-5 border-b border-slate-200/80 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-blue-700">
            <span className="h-[2px] w-6 rounded-full bg-blue-600" />
            Historial de compras
          </p>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-black tracking-tight text-[#0B1E59]">
            Mis Pedidos
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Consulta el estado de tus compras y descarga tus comprobantes electrónicos en PDF.
          </p>
        </div>

        {/* Selector funcional por estado + actualizar discreto */}
        {orders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200/90 bg-white/90 p-1 shadow-sm">
              {(
                [
                  { id: 'TODOS', label: 'Todos', count: orders.length },
                  { id: 'EN_CURSO', label: 'En curso', count: enCursoOrders.length },
                  { id: 'COMPLETADOS', label: 'Entregados', count: completadosOrders.length },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#0B1E59] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}{' '}
                    <span className={active ? 'text-blue-200' : 'text-slate-400'}>
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={fetchOrders}
              className="rounded-xl border border-slate-200/90 bg-white/90 hover:bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-blue-700 shadow-sm transition cursor-pointer"
            >
              Actualizar
            </button>
          </div>
        )}
      </header>

      {/* Lista de órdenes */}
      {orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-12 text-center">
          <p className="text-base font-extrabold text-slate-900">
            Aún no registras compras en tu cuenta
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Tus órdenes y comprobantes electrónicos aparecerán aquí automáticamente.
          </p>
          <Link
            href="/catalogo"
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition"
          >
            Ver catálogo de productos
            <ArrowUpRight size={15} />
          </Link>
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center">
          <p className="text-sm font-bold text-slate-800">
            No tienes pedidos en esta categoría en este momento.
          </p>
          <button
            type="button"
            onClick={() => setFilter('TODOS')}
            className="mt-3 text-xs font-bold text-blue-700 hover:underline cursor-pointer"
          >
            Ver todos los pedidos
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => (
            <OrderCard key={order.id} order={order} token={token} />
          ))}
        </div>
      )}
    </div>
  );
}
