'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Tags,
  Plus,
  Edit,
  Trash2,
  Search,
  CheckCircle2,
  X,
} from 'lucide-react';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import { adminFetch, extractApiError, getAdminUser } from '@/lib/adminAuth';

interface Categoria {
  id: string;
  nombre: string;
  estado: boolean;
}

export default function AdminCategoriasPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarModal, setMostrarModal] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<Categoria | null>(null);
  const [formData, setFormData] = useState({ nombre: '', estado: true });
  const [guardando, setGuardando] = useState(false);
  const [userRole, setUserRole] = useState('');
  const { toasts, showToast, dismissToast } = useAdminToast();

  const cargarCategorias = useCallback(async () => {
    setCargando(true);
    try {
      const res = await adminFetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        if (data.success) setCategorias(data.data || []);
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'Error al cargar categorías'), 'error');
      }
    } catch {
      showToast('Error al conectar con el servidor.', 'error');
    } finally {
      setCargando(false);
    }
  }, [showToast]);

  useEffect(() => {
    setUserRole(getAdminUser()?.rol || '');
    cargarCategorias();
  }, [cargarCategorias]);

  const abrirModalCrear = () => {
    setCategoriaEditando(null);
    setFormData({ nombre: '', estado: true });
    setMostrarModal(true);
  };

  const abrirModalEditar = (cat: Categoria) => {
    setCategoriaEditando(cat);
    setFormData({ nombre: cat.nombre, estado: cat.estado });
    setMostrarModal(true);
  };

  const guardarCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const endpoint = categoriaEditando
        ? `/api/categories/${categoriaEditando.id}`
        : '/api/categories';
      const method = categoriaEditando ? 'PATCH' : 'POST';

      const res = await adminFetch(endpoint, {
        method,
        body: JSON.stringify({ nombre: formData.nombre.trim(), estado: formData.estado }),
      });

      if (res.ok) {
        const data = await res.json();
        if (categoriaEditando) {
          setCategorias((prev) =>
            prev.map((c) => (c.id === categoriaEditando.id ? data.data : c))
          );
          showToast('Categoría actualizada.', 'success');
        } else {
          setCategorias((prev) => [...prev, data.data]);
          showToast('Categoría creada.', 'success');
        }
        setMostrarModal(false);
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'Error al guardar categoría'), 'error');
      }
    } catch {
      showToast('Error de red al guardar categoría.', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const eliminarCategoria = async (cat: Categoria) => {
    try {
      const res = await adminFetch(`/api/categories/${cat.id}`, { method: 'DELETE' });
      if (res.ok) {
        setCategorias((prev) => prev.filter((c) => c.id !== cat.id));
        showToast(`Categoría "${cat.nombre}" eliminada.`, 'success');
      } else if (res.status !== 401) {
        showToast(
          await extractApiError(
            res,
            'No se puede eliminar porque tiene productos asociados.'
          ),
          'error'
        );
      }
    } catch {
      showToast('Error de red al eliminar categoría.', 'error');
    }
  };

  const categoriasFiltradas = categorias.filter((c) =>
    c.nombre.toLowerCase().includes(busqueda.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Taxonomía"
        title="Gestión de Categorías"
        description="Organiza tus líneas de equipos para que los clientes filtren rápido en tienda."
        actions={
          <button
            type="button"
            onClick={abrirModalCrear}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm cursor-pointer"
          >
            <Plus size={16} />
            Nueva Categoría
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
            placeholder="Buscar categoría por nombre..."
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
                <th className="px-6 py-3.5">Nombre</th>
                <th className="px-6 py-3.5">Estado</th>
                <th className="px-6 py-3.5">UUID (Para Excel)</th>
                <th className="px-6 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                    Cargando categorías...
                  </td>
                </tr>
              ) : categoriasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                    No se encontraron categorías.
                  </td>
                </tr>
              ) : (
                categoriasFiltradas.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Tags size={16} />
                        </div>
                        <span className="font-bold text-slate-900">{c.nombre}</span>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${
                          c.estado
                            ? 'text-emerald-700 bg-emerald-100'
                            : 'text-slate-600 bg-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            c.estado ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                        />
                        {c.estado ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>

                    <td className="px-6 py-4 font-mono text-xs text-slate-500">{c.id}</td>

                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => abrirModalEditar(c)}
                          className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                          title="Editar"
                        >
                          <Edit size={16} />
                        </button>
                        {userRole === 'SUPER_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => eliminarCategoria(c)}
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
                {categoriaEditando ? 'Editar Categoría' : 'Nueva Categoría'}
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

            <form onSubmit={guardarCategoria} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Nombre de Categoría *
                </label>
                <input
                  type="text"
                  placeholder="Ej: Cámaras de Seguridad, Routers..."
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
                  required
                  minLength={2}
                />
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.estado}
                  onChange={(e) => setFormData({ ...formData, estado: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-sm font-bold text-slate-800">Categoría activa en tienda</span>
              </label>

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
                  disabled={guardando}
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
