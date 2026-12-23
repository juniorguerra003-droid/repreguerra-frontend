'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Eye,
  X,
  User as UserIcon,
  Calendar,
  FileText,
  Search,
  CheckCircle2,
  Send,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import { adminFetch, extractApiError } from '@/lib/adminAuth';

interface Complaint {
  id: string;
  nombres: string;
  documento: string;
  email: string;
  telefono: string | null;
  domicilio: string;
  tipoBien: string;
  montoReclamado: string | null;
  descripcionBien: string;
  tipoReclamo: string;
  detalle: string;
  pedido: string;
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'RESUELTO' | string;
  respuesta: string | null;
  createdAt: string;
}

const STATUS_STYLES: Record<string, string> = {
  PENDIENTE: 'bg-amber-50 text-amber-700 border-amber-200',
  EN_PROCESO: 'bg-blue-50 text-blue-700 border-blue-200',
  RESUELTO: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function ReclamoDetailModal({
  reclamo,
  onClose,
  onSave,
}: {
  reclamo: Complaint;
  onClose: () => void;
  onSave: (id: string, estado: string, respuesta: string) => Promise<void>;
}) {
  const [estado, setEstado] = useState(reclamo.estado);
  const [respuesta, setRespuesta] = useState(reclamo.respuesta || '');
  const [guardando, setGuardando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await onSave(reclamo.id, estado, respuesta);
      onClose();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <BookOpen size={19} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Hoja de Reclamación #{reclamo.id.slice(0, 8).toUpperCase()}
              </h2>
              <p className="text-xs text-slate-500">
                {new Date(reclamo.createdAt).toLocaleDateString('es-PE', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl transition-colors"
            aria-label="Cerrar detalle"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
                <UserIcon size={13} className="text-blue-600" /> Consumidor
              </p>
              <p className="text-sm font-bold text-slate-900">{reclamo.nombres}</p>
              <p className="text-slate-600">DNI/RUC: {reclamo.documento}</p>
              <p className="text-slate-600">{reclamo.email}</p>
              {reclamo.telefono && <p className="text-slate-600">Tel: {reclamo.telefono}</p>}
              <p className="text-slate-600 pt-1">{reclamo.domicilio}</p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
                <FileText size={13} className="text-indigo-600" /> Bien Contratado
              </p>
              <p className="text-sm font-bold text-slate-900">
                {reclamo.tipoBien} · {reclamo.tipoReclamo}
              </p>
              <p className="text-slate-700">{reclamo.descripcionBien}</p>
              {reclamo.montoReclamado && (
                <p className="font-extrabold text-slate-900 pt-1">
                  Monto: S/ {Number(reclamo.montoReclamado).toFixed(2)}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl border border-slate-200 bg-white">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Detalle del reclamo o queja
              </p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{reclamo.detalle}</p>
            </div>

            <div className="p-4 rounded-2xl border border-blue-100 bg-blue-50/50">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">
                Pedido concreto del cliente
              </p>
              <p className="text-sm text-slate-800 font-medium whitespace-pre-wrap">
                {reclamo.pedido}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Estado del caso
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              >
                <option value="PENDIENTE">PENDIENTE</option>
                <option value="EN_PROCESO">EN_PROCESO</option>
                <option value="RESUELTO">RESUELTO</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Respuesta oficial de la empresa
              </label>
              <textarea
                rows={3}
                value={respuesta}
                onChange={(e) => setRespuesta(e.target.value)}
                placeholder="Registra la solución brindada o las acciones tomadas frente al reclamo..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Send size={15} />
              {guardando ? 'Guardando...' : 'Guardar resolución'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminReclamosPage() {
  const [reclamos, setReclamos] = useState<Complaint[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [reclamoSeleccionado, setReclamoSeleccionado] = useState<Complaint | null>(null);
  const [recentComplaintWhatsApp, setRecentComplaintWhatsApp] = useState<{
    shortId: string;
    whatsappUrl: string;
  } | null>(null);
  const { toasts, showToast, dismissToast } = useAdminToast();

  const cargarReclamos = useCallback(async () => {
    setCargando(true);
    try {
      const res = await adminFetch('/api/complaints');
      if (res.ok) {
        const data = await res.json();
        if (data.success) setReclamos(data.data || []);
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudieron cargar los reclamos'), 'error');
      }
    } catch {
      showToast('Error al conectar con el servidor de reclamos.', 'error');
    } finally {
      setCargando(false);
    }
  }, [showToast]);

  useEffect(() => {
    cargarReclamos();
  }, [cargarReclamos]);

  const actualizarReclamo = async (id: string, estado: string, respuesta?: string) => {
    try {
      const res = await adminFetch(`/api/complaints/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          estado,
          ...(respuesta !== undefined && { respuesta }),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const updated = data?.data;
        setReclamos((prev) =>
          prev.map((r) =>
            r.id === id
              ? {
                  ...r,
                  estado: updated?.estado ?? estado,
                  respuesta: updated?.respuesta ?? respuesta ?? r.respuesta,
                }
              : r
          )
        );
        if (data?.notification?.whatsappUrl) {
          setRecentComplaintWhatsApp({
            shortId: id.slice(0, 8).toUpperCase(),
            whatsappUrl: data.notification.whatsappUrl,
          });
        }
        showToast('Reclamo actualizado y notificación registrada.', 'success');
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo actualizar el reclamo'), 'error');
      }
    } catch {
      showToast('Error de red al actualizar el reclamo.', 'error');
    }
  };

  const reclamosFiltrados = reclamos.filter((r) => {
    const matchEstado = filtroEstado === 'TODOS' || r.estado === filtroEstado;
    const q = busqueda.trim().toLowerCase();
    if (!q) return matchEstado;
    const matchQuery =
      r.nombres.toLowerCase().includes(q) ||
      r.documento.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.descripcionBien.toLowerCase().includes(q);
    return matchEstado && matchQuery;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Atención al Cliente"
        title="Libro de Reclamaciones"
        description="Gestiona quejas y reclamos de clientes, registra respuestas oficiales y envía notificaciones."
        actions={
          <button
            type="button"
            onClick={cargarReclamos}
            disabled={cargando}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
            Actualizar
          </button>
        }
      />

      {recentComplaintWhatsApp && (
        <div className="bg-emerald-950 text-emerald-50 border border-emerald-700/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="text-xs sm:text-sm">
            <p className="font-bold">
              Respuesta oficial registrada para Reclamo #{recentComplaintWhatsApp.shortId}
            </p>
            <p className="text-emerald-200/90 text-xs">
              Correo de respuesta registrado en bitácora. También puedes notificar al consumidor por WhatsApp:
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={recentComplaintWhatsApp.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold"
            >
              <MessageSquare size={14} />
              Enviar respuesta por WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setRecentComplaintWhatsApp(null)}
              className="p-1.5 text-emerald-300 hover:text-white"
              aria-label="Cerrar aviso"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Buscar por nombre, DNI/RUC, correo o producto..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {['TODOS', 'PENDIENTE', 'EN_PROCESO', 'RESUELTO'].map((st) => {
            const count =
              st === 'TODOS'
                ? reclamos.length
                : reclamos.filter((r) => r.estado === st).length;
            const active = filtroEstado === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFiltroEstado(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3.5">Consumidor</th>
                <th className="px-6 py-3.5">Tipo / Bien</th>
                <th className="px-6 py-3.5">Fecha</th>
                <th className="px-6 py-3.5">Estado</th>
                <th className="px-6 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    Cargando reclamos...
                  </td>
                </tr>
              ) : reclamosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    No hay reclamos que coincidan con los filtros.
                  </td>
                </tr>
              ) : (
                reclamosFiltrados.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{r.nombres}</p>
                      <p className="text-xs text-slate-500">
                        {r.documento} · {r.email}
                      </p>
                      {r.respuesta && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-1">
                          <CheckCircle2 size={12} /> Respondido
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md mb-1 ${
                          r.tipoReclamo === 'RECLAMO'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {r.tipoReclamo}
                      </span>
                      <p className="text-xs text-slate-700 font-medium line-clamp-1 max-w-xs">
                        {r.descripcionBien}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={13} />
                        {new Date(r.createdAt).toLocaleDateString('es-PE', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <select
                        value={r.estado}
                        onChange={(e) => actualizarReclamo(r.id, e.target.value)}
                        className={`text-xs font-bold rounded-xl px-3 py-1.5 border outline-none cursor-pointer ${
                          STATUS_STYLES[r.estado] ||
                          'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <option value="PENDIENTE" className="bg-white text-slate-900">
                          PENDIENTE
                        </option>
                        <option value="EN_PROCESO" className="bg-white text-slate-900">
                          EN_PROCESO
                        </option>
                        <option value="RESUELTO" className="bg-white text-slate-900">
                          RESUELTO
                        </option>
                      </select>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setReclamoSeleccionado(r)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Eye size={14} /> Atender
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {reclamoSeleccionado && (
        <ReclamoDetailModal
          reclamo={reclamoSeleccionado}
          onClose={() => setReclamoSeleccionado(null)}
          onSave={async (id, estado, respuesta) => {
            await actualizarReclamo(id, estado, respuesta);
          }}
        />
      )}

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
