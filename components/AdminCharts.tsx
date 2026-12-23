'use client';

import { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { TrendingUp, ShoppingBag } from 'lucide-react';
import { adminFetch } from '@/lib/adminAuth';

interface VentaPorDia {
  fecha: string;
  total: number;
  cantidad: number;
}

interface PedidoPorEstado {
  estado: string;
  cantidad: number;
}

const STATE_COLORS: Record<string, string> = {
  PENDIENTE: '#f59e0b',
  PROCESANDO: '#3b82f6',
  ENVIADO: '#8b5cf6',
  COMPLETADO: '#10b981',
  CANCELADO: '#ef4444',
};

const STATE_LABELS: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  PROCESANDO: 'Procesando',
  ENVIADO: 'Enviado',
  COMPLETADO: 'Completado',
  CANCELADO: 'Cancelado',
};

export default function AdminCharts() {
  const [ventasPorDia, setVentasPorDia] = useState<VentaPorDia[]>([]);
  const [pedidosPorEstado, setPedidosPorEstado] = useState<PedidoPorEstado[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await adminFetch('/api/orders/admin/analytics');
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.data) {
            setVentasPorDia(data.data.ventasPorDia || []);
            setPedidosPorEstado(data.data.pedidosPorEstado || []);
          }
        }
      } catch (err) {
        console.error('Error cargando gráficos:', err);
      } finally {
        setCargando(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (cargando) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse p-6" />
        <div className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse p-6" />
      </div>
    );
  }

  const formatXAxis = (tickItem: string) => {
    const parts = tickItem.split('-').map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
      const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
      return localDate.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
    }
    return tickItem;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Gráfico 1: Ingresos últimos 7 días */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp size={18} className="text-blue-600" />
              Ingresos (Últimos 7 días)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Facturación diaria en Soles (excluye pedidos cancelados)
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ventasPorDia} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="fecha"
                tickFormatter={formatXAxis}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
                tickFormatter={(val) => `S/${val}`}
              />
              <Tooltip
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                }}
                formatter={(value) => [`S/ ${Number(value ?? 0).toFixed(2)}`, 'Ingresos']}
                labelFormatter={(label) => formatXAxis(String(label))}
              />
              <Bar dataKey="total" fill="#2563eb" radius={[8, 8, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gráfico 2: Pedidos por estado */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag size={18} className="text-indigo-600" />
              Pedidos por Estado (7 días)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribución reciente de órdenes recibidas
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          {pedidosPorEstado.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              No hay pedidos registrados en los últimos 7 días.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={pedidosPorEstado}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="estado"
                  tickFormatter={(v) => STATE_LABELS[v] || v}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                  dy={8}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                  }}
                  formatter={(value) => [value ?? 0, 'Pedidos']}
                  labelFormatter={(label) => STATE_LABELS[String(label)] || String(label)}
                />
                <Bar dataKey="cantidad" radius={[8, 8, 0, 0]} maxBarSize={52}>
                  {pedidosPorEstado.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={STATE_COLORS[entry.estado] || '#64748b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
