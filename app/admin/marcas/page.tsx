'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Bookmark,
  Plus,
  Edit,
  Trash2,
  Search,
  CheckCircle2,
  Upload,
  X,
} from 'lucide-react';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import {
  adminFetch,
  extractApiError,
  getAdminUser,
  resolveImageUrl,
} from '@/lib/adminAuth';

interface Marca {
  id: string;
  nombre: string;
  logo_url?: string | null;
  estado: boolean;
}

export default function AdminMarcasPage() {
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarModal, setMostrarModal] = useState(false);
  const [marcaEditando, setMarcaEditando] = useState<Marca | null>(null);
  const [formData, setFormData] = useState({ nombre: '', logo_url: '', estado: true });
  const [subiendoLogo, setSubiendoLogo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [userRole, setUserRole] = useState('');
  const { toasts, showToast, dismissToast } = useAdminToast();

  const cargarMarcas = useCallback(async () => {
    setCargando(true);
    try {
      const res = await adminFetch('/api/brands');
      if (res.ok) {
        const data = await res.json();
        if (data.success) setMarcas(data.data || []);
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'Error al cargar marcas'), 'error');
      }
    } catch {
      showToast('Error al conectar con el servidor.', 'error');
    } finally {
      setCargando(false);
    }
  }, [showToast]);

  useEffect(() => {
    setUserRole(getAdminUser()?.rol || '');
    cargarMarcas();
  }, [cargarMarcas]);

  const abrirModalCrear = () => {
    setMarcaEditando(null);
    setFormData({ nombre: '', logo_url: '', estado: true });
    setMostrarModal(true);
  };

  const abrirModalEditar = (marca: Marca) => {
    setMarcaEditando(marca);
    setFormData({
      nombre: marca.nombre,
      logo_url: marca.logo_url || '',
      estado: marca.estado,
    });
    setMostrarModal(true);
  };

  const subirLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSubiendoLogo(true);
    try {
      const body = new FormData();
      body.append('image', file);

      const res = await adminFetch('/api/upload', {
        method: 'POST',
        body,
      });

      if (res.ok) {
        const data = await res.json();
        setFormData((prev) => ({ ...prev, logo_url: resolveImageUrl(data.url) }));
        showToast('Logo subido correctamente.', 'success');
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo subir el logo'), 'error');
      }
    } catch {
      showToast('Error de red al subir el logo.', 'error');
    } finally {
      setSubiendoLogo(false);
    }
  };

  const guardarMarca = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const endpoint = marcaEditando ? `/api/brands/${marcaEditando.id}` : '/api/brands';
      const method = marcaEditando ? 'PATCH' : 'POST';

      const payload: Record<string, unknown> = {
        nombre: formData.nombre.trim(),
        logo_url: formData.logo_url.trim(),
      };
      if (marcaEditando) payload.estado = formData.estado;

      const res = await adminFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (marcaEditando) {
          setMarcas((prev) =>
            prev.map((m) => (m.id === marcaEditando.id ? data.data : m))
          );
          showToast('Marca actualizada.', 'success');
        } else {
          setMarcas((prev) => [...prev, data.data]);
          showToast('Marca creada.', 'success');
        }
        setMostrarModal(false);
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'Error al guardar la marca'), 'error');
      }
    } catch {
      showToast('Error de red al guardar la marca.', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const eliminarMarca = async (marca: Marca) => {
    try {
      const res = await adminFetch(`/api/brands/${marca.id}`, { method: 'DELETE' });
      if (res.ok) {
        setMarcas((prev) => prev.filter((m) => m.id !== marca.id));
        showToast(`Marca "${marca.nombre}" eliminada.`, 'success');
      } else if (res.status !== 401) {
        showToast(
          await extractApiError(res, 'No se pudo eliminar (verifica si tiene productos asociados).'),
          'error'
        );
      }
    } catch {
      showToast('Error de red al eliminar la marca.', 'error');
    }
  };

  const marcasFiltradas = marcas.filter((m) =>
    m.nombre.toLowerCase().includes(busqueda.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Fabricantes y Socios"
        title="Gestión de Marcas"
        description="Administra los fabricantes y logotipos oficiales mostrados en la pasarela de la tienda."
        actions={
          <button
            type="button"
            onClick={abrirModalCrear}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm cursor-pointer"
          >
            <Plus size={16} />
            Nueva Marca
          </button>
        }
      />

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Buscar marca por nombre..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3.5">Marca</th>
                <th className="px-6 py-3.5">Estado</th>
                <th className="px-6 py-3.5">UUID</th>
                <th className="px-6 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                    Cargando marcas...
                  </td>
                </tr>
              ) : marcasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                    No se encontraron marcas.
                  </td>
                </tr>
              ) : (
                marcasFiltradas.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        {m.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveImageUrl(m.logo_url)}
                            alt={m.nombre}
                            className="w-11 h-11 rounded-xl object-contain border border-slate-200 bg-white p-1.5"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <Bookmark size={17} />
                          </div>
                        )}
                        <span className="font-bold text-slate-900">{m.nombre}</span>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${
                          m.estado
                            ? 'text-emerald-700 bg-emerald-100'
                            : 'text-slate-600 bg-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            m.estado ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                        />
                        {m.estado ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>

                    <td className="px-6 py-4 font-mono text-xs text-slate-500">{m.id}</td>

                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => abrirModalEditar(m)}
                          className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                          title="Editar"
                        >
                          <Edit size={16} />
                        </button>
                        {userRole === 'SUPER_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => eliminarMarca(m)}
                            className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {mostrarModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {marcaEditando ? 'Editar Marca' : 'Nueva Marca'}
              </h2>
              <button
                type="button"
                onClick={() => setMostrarModal(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={guardarMarca} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Nombre de la Marca *
                </label>
                <input
                  type="text"
                  placeholder="Ej: Hikvision, Legrand, BTicino..."
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
                  required
                  minLength={2}
                />
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Logo de la Marca
                </label>
                <div className="flex items-center gap-3">
                  {formData.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveImageUrl(formData.logo_url)}
                      alt="Logo preview"
                      className="w-12 h-12 rounded-xl object-contain border border-slate-200 bg-slate-50 p-1 shrink-0"
                    />
                  ) : null}
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer">
                    <Upload size={14} />
                    {subiendoLogo ? 'Subiendo...' : 'Subir logo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={subirLogo}
                      disabled={subiendoLogo}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="O pega URL del logo (https://...)"
                  value={formData.logo_url}
                  onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
                />
              </div>

              {marcaEditando && (
                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.estado}
                    onChange={(e) => setFormData({ ...formData, estado: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm font-bold text-slate-800">Marca activa en tienda</span>
                </label>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setMostrarModal(false)}
                  className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando || subiendoLogo}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl cursor-pointer"
                >
                  <CheckCircle2 size={16} />
                  {guardando ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
