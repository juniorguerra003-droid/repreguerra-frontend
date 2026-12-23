'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  DollarSign,
  ShoppingCart,
  Package,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  Sparkles,
} from 'lucide-react';
import AdminCharts from '@/components/AdminCharts';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import { adminFetch, extractApiError, getAdminUser } from '@/lib/adminAuth';

interface OrderSummary {
  ingresosTotales: string | number;
  pedidosTotales: number;
  resumenEstados: Array<{
    estado: string;
    cantidad: number;
  }>;
}

interface Product {
  id: string;
  nombre: string;
  sku: string;
  precio: string | number;
  stock: number;
  estado: boolean;
  category?: { nombre: string };
}

const ORDER_STATUS_META: Record<
  string,
  { label: string; badgeClass: string; icon: typeof Clock }
> = {
  PENDIENTE: {
    label: 'Pendientes',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  PROCESANDO: {
    label: 'Procesando',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Sparkles,
  },
  ENVIADO: {
    label: 'Enviados',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Truck,
  },
  COMPLETADO: {
    label: 'Completados',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  CANCELADO: {
    label: 'Cancelados',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle,
  },
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<OrderSummary | null>(null);
  const [productos, setProductos] = useState<Product[]>([]);
  const [cargando, setCargando] = useState(true);
  const [adminName, setAdminName] = useState('Administrador');
  const { toasts, showToast, dismissToast } = useAdminToast();

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const [statsRes, prodRes] = await Promise.all([
        adminFetch('/api/orders/admin/stats'),
        adminFetch('/api/products?includeInactive=true'),
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        if (statsData.success) setStats(statsData.data);
      } else if (statsRes.status !== 401) {
        showToast(await extractApiError(statsRes, 'No se pudieron cargar las métricas'), 'error');
      }

      if (prodRes.ok) {
        const prodData = await prodRes.json();
        if (prodData.success) setProductos(prodData.data || []);
      }
    } catch {
      showToast('Error de conexión con el servidor al cargar métricas.', 'error');
    } finally {
      setCargando(false);
    }
  }, [showToast]);

  useEffect(() => {
    const user = getAdminUser();
    if (user?.nombre) setAdminName(user.nombre);
    cargarDatos();
  }, [cargarDatos]);

  const productosActivos = productos.filter((p) => p.estado);
  const lowStockProducts = productosActivos.filter((p) => p.stock <= 5);
  const valorInventario = productosActivos.reduce(
    (acc, p) => acc + Number(p.precio || 0) * p.stock,
    0
  );
  const ingresosTotalesNum = Number(stats?.ingresosTotales || 0);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        badge="Panel Ejecutivo"
        title={`Hola, ${adminName}`}
        description="Resumen operativo, métricas de facturación y alertas tempranas de inventario."
        actions={
          <>
            <Link
              href="/admin/pedidos"
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Ver pedidos
            </Link>
            <button
              type="button"
              onClick={cargarDatos}
              disabled={cargando}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
            >
              <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
              Actualizar
            </button>
          </>
        }
      />

      {cargando ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {/* KPIs principales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Ingresos Netos
                </p>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <DollarSign size={19} />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
                S/ {ingresosTotalesNum.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">Pedidos válidos acumulados</p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Pedidos Totales
                </p>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ShoppingCart size={19} />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
                {stats?.pedidosTotales || 0}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">Órdenes registradas</p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Valor de Stock Activo
                </p>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Package size={19} />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
                S/ {valorInventario.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                {productosActivos.length} activos · {productos.length - productosActivos.length} inactivos
              </p>
            </div>

            <div
              className={`rounded-2xl p-6 border shadow-sm ${
                lowStockProducts.length > 0
                  ? 'bg-rose-50/70 border-rose-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${
                    lowStockProducts.length > 0 ? 'text-rose-700' : 'text-slate-500'
                  }`}
                >
                  Stock Crítico (&le; 5)
                </p>
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    lowStockProducts.length > 0
                      ? 'bg-rose-100 text-rose-600'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <AlertTriangle size={19} />
                </div>
              </div>
              <p
                className={`text-3xl font-extrabold mt-3 tracking-tight ${
                  lowStockProducts.length > 0 ? 'text-rose-700' : 'text-slate-900'
                }`}
              >
                {lowStockProducts.length}
              </p>
              <p
                className={`text-xs mt-1.5 ${
                  lowStockProducts.length > 0 ? 'text-rose-600 font-medium' : 'text-slate-500'
                }`}
              >
                {lowStockProducts.length > 0
                  ? 'Productos por agotarse'
                  : 'Todo el catálogo con stock saludable'}
              </p>
            </div>
          </div>

          {/* Resumen rápido por estado */}
          {stats?.resumenEstados && stats.resumenEstados.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Estado Global de Pedidos
              </p>
              <div className="flex flex-wrap gap-3">
                {stats.resumenEstados.map((item) => {
                  const meta = ORDER_STATUS_META[item.estado] || {
                    label: item.estado,
                    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
                    icon: Clock,
                  };
                  const Icon = meta.icon;
                  return (
                    <div
                      key={item.estado}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold ${meta.badgeClass}`}
                    >
                      <Icon size={14} />
                      <span>{meta.label}:</span>
                      <span className="text-sm font-black">{item.cantidad}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Gráficos */}
          <AdminCharts />

          {/* Tabla de alertas de stock */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertTriangle
                  size={18}
                  className={lowStockProducts.length > 0 ? 'text-rose-500' : 'text-emerald-500'}
                />
                <h2 className="text-base font-bold text-slate-900">
                  Alertas de Reposición de Stock
                </h2>
              </div>
              <Link
                href="/admin/productos"
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
              >
                Gestionar catálogo <ArrowUpRight size={14} />
              </Link>
            </div>

            {lowStockProducts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No hay productos activos con stock menor o igual a 5 unidades.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-3.5">Producto</th>
                      <th className="px-6 py-3.5">Categoría</th>
                      <th className="px-6 py-3.5">SKU</th>
                      <th className="px-6 py-3.5">Precio</th>
                      <th className="px-6 py-3.5 text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {lowStockProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-3.5 font-semibold text-slate-900">{p.nombre}</td>
                        <td className="px-6 py-3.5 text-slate-500">
                          {p.category?.nombre || 'Sin categoría'}
                        </td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-500">{p.sku}</td>
                        <td className="px-6 py-3.5 font-semibold text-slate-700">
                          S/ {Number(p.precio).toFixed(2)}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                              p.stock === 0
                                ? 'bg-rose-600 text-white'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {p.stock === 0 ? 'Agotado' : `${p.stock} uds.`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
