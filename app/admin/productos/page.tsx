'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Image as ImageIcon,
  Box,
  DollarSign,
  UploadCloud,
  RotateCcw,
  X,
} from 'lucide-react';
import BulkUploadModal from '@/components/BulkUploadModal';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import {
  adminFetch,
  extractApiError,
  getAdminUser,
  resolveImageUrl,
} from '@/lib/adminAuth';
import { getSupabaseClient } from '@/lib/supabaseClient';

interface Categoria {
  id: string;
  nombre: string;
}

interface Marca {
  id: string;
  nombre: string;
}

interface Producto {
  id: string;
  nombre: string;
  sku: string;
  descripcion: string | null;
  precio: number | string;
  enOferta: boolean;
  precioOferta?: number | string | null;
  mostrarPrecio: boolean;
  stock: number;
  imagen_url: string | null;
  categoryId: string;
  brandId?: string | null;
  estado: boolean;
  category?: { id: string; nombre: string };
  brand?: { id: string; nombre: string } | null;
}

export default function AdminProductosPage() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('TODAS');
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | 'ACTIVOS' | 'INACTIVOS' | 'STOCK_BAJO'>('ACTIVOS');

  const [mostrarModal, setMostrarModal] = useState(false);
  const [mostrarBulkModal, setMostrarBulkModal] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [userRole, setUserRole] = useState('');

  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    precio: '',
    enOferta: false,
    precioOferta: '',
    mostrarPrecio: true,
    stock: '',
    imagen_url: '',
    categoryId: '',
    brandId: '',
    estado: true,
  });

  const { toasts, showToast, dismissToast } = useAdminToast();

  const cargarTodo = useCallback(async () => {
    setCargando(true);
    try {
      const [prodRes, catRes, brandRes] = await Promise.all([
        adminFetch('/api/products?includeInactive=true'),
        adminFetch('/api/categories'),
        adminFetch('/api/brands'),
      ]);

      if (prodRes.ok) {
        const data = await prodRes.json();
        if (data.success) setProductos(data.data || []);
      } else if (prodRes.status !== 401) {
        showToast(await extractApiError(prodRes, 'Error al cargar productos'), 'error');
      }

      if (catRes.ok) {
        const catData = await catRes.json();
        if (catData.success) setCategorias(catData.data || []);
      }

      if (brandRes.ok) {
        const brandData = await brandRes.json();
        if (brandData.success) setMarcas(brandData.data || []);
      }
    } catch {
      showToast('Error de conexión con el backend.', 'error');
    } finally {
      setCargando(false);
    }
  }, [showToast]);

  useEffect(() => {
    setUserRole(getAdminUser()?.rol || '');
    cargarTodo();
  }, [cargarTodo]);

  const abrirModal = (p: Producto) => {
    setProductoEditando(p);
    setFormData({
      nombre: p.nombre,
      descripcion: p.descripcion || '',
      precio: String(p.precio),
      enOferta: Boolean(p.enOferta),
      precioOferta: p.precioOferta ? String(p.precioOferta) : '',
      mostrarPrecio: p.mostrarPrecio !== undefined ? p.mostrarPrecio : true,
      stock: String(p.stock),
      imagen_url: p.imagen_url || '',
      categoryId: p.categoryId || p.category?.id || '',
      brandId: p.brandId || p.brand?.id || '',
      estado: p.estado,
    });
    setMostrarModal(true);
  };

  const subirImagen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const supabase = getSupabaseClient();
    if (!supabase) {
      showToast('Configura las credenciales de Supabase en .env.local para subir imágenes.', 'error');
      return;
    }

    setSubiendoImagen(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const filePath = `productos/${fileName}`;

      const { error } = await supabase.storage.from('productos').upload(filePath, file);
      if (error) {
        showToast(`Error al subir imagen: ${error.message}`, 'error');
        return;
      }

      const { data: publicUrlData } = supabase.storage.from('productos').getPublicUrl(filePath);
      setFormData((prev) => ({ ...prev, imagen_url: publicUrlData.publicUrl }));
      showToast('Imagen subida correctamente.', 'success');
    } catch {
      showToast('Error inesperado al subir la imagen.', 'error');
    } finally {
      setSubiendoImagen(false);
    }
  };

  const guardarCambios = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoEditando) return;

    const precioNum = Number(formData.precio);
    const stockNum = Number(formData.stock);
    const precioOfertaNum = formData.enOferta && formData.precioOferta ? Number(formData.precioOferta) : null;

    if (Number.isNaN(precioNum) || precioNum <= 0) {
      showToast('El precio debe ser mayor a 0.', 'error');
      return;
    }
    if (formData.enOferta && (!precioOfertaNum || precioOfertaNum <= 0 || precioOfertaNum >= precioNum)) {
      showToast('El precio de oferta debe ser válido y menor al precio normal.', 'error');
      return;
    }

    setGuardando(true);
    try {
      const res = await adminFetch(`/api/products/${productoEditando.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim() || null,
          precio: precioNum,
          enOferta: formData.enOferta,
          precioOferta: precioOfertaNum,
          mostrarPrecio: formData.mostrarPrecio,
          stock: stockNum,
          imagen_url: formData.imagen_url.trim(),
          categoryId: formData.categoryId,
          brandId: formData.brandId || null,
          estado: formData.estado,
        }),
      });

      if (res.ok) {
        const catElegida = categorias.find((c) => c.id === formData.categoryId);
        const brandElegida = marcas.find((m) => m.id === formData.brandId) || null;
        setProductos((prev) =>
          prev.map((p) =>
            p.id === productoEditando.id
              ? {
                  ...p,
                  nombre: formData.nombre.trim(),
                  descripcion: formData.descripcion.trim() || null,
                  precio: precioNum,
                  enOferta: formData.enOferta,
                  precioOferta: precioOfertaNum,
                  mostrarPrecio: formData.mostrarPrecio,
                  stock: stockNum,
                  imagen_url: formData.imagen_url.trim(),
                  categoryId: formData.categoryId,
                  category: catElegida || p.category,
                  brandId: formData.brandId || null,
                  brand: brandElegida,
                  estado: formData.estado,
                }
              : p
          )
        );
        setMostrarModal(false);
        showToast('Producto actualizado con éxito.', 'success');
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo actualizar el producto'), 'error');
      }
    } catch {
      showToast('Error al guardar cambios del producto.', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstadoProducto = async (p: Producto, activar: boolean) => {
    try {
      const res = activar
        ? await adminFetch(`/api/products/${p.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ estado: true }),
          })
        : await adminFetch(`/api/products/${p.id}`, { method: 'DELETE' });

      if (res.ok) {
        setProductos((prev) =>
          prev.map((item) => (item.id === p.id ? { ...item, estado: activar } : item))
        );
        showToast(
          activar ? `Producto "${p.nombre}" reactivado.` : `Producto "${p.nombre}" desactivado.`,
          'success'
        );
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo cambiar el estado'), 'error');
      }
    } catch {
      showToast('Error de red al cambiar el estado del producto.', 'error');
    }
  };

  const productosFiltrados = productos.filter((p) => {
    const matchStatus =
      filtroEstado === 'TODOS' ||
      (filtroEstado === 'ACTIVOS' && p.estado) ||
      (filtroEstado === 'INACTIVOS' && !p.estado) ||
      (filtroEstado === 'STOCK_BAJO' && p.estado && p.stock <= 5);

    const matchCategory = filtroCategoria === 'TODAS' || p.categoryId === filtroCategoria;
    const q = busqueda.trim().toLowerCase();
    const matchQuery =
      !q || p.nombre.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);

    return matchStatus && matchCategory && matchQuery;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Catálogo e Inventario"
        title="Gestión de Productos"
        description="Administra precios, ofertas, stock, marcas e imágenes de todo el catálogo."
        actions={
          <>
            <button
              type="button"
              onClick={() => setMostrarBulkModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <UploadCloud size={16} className="text-blue-600" />
              Importar Excel
            </button>
            <Link
              href="/admin/productos/nuevo"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-colors"
            >
              <Plus size={16} />
              Nuevo Producto
            </Link>
          </>
        }
      />

      {/* Filtros */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Buscar por nombre o SKU..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          >
            <option value="TODAS">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'ACTIVOS', label: `Activos (${productos.filter((p) => p.estado).length})` },
              { key: 'INACTIVOS', label: `Inactivos (${productos.filter((p) => !p.estado).length})` },
              { key: 'STOCK_BAJO', label: `Stock Bajo (${productos.filter((p) => p.estado && p.stock <= 5).length})` },
              { key: 'TODOS', label: `Todos (${productos.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFiltroEstado(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                filtroEstado === tab.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Producto</th>
                <th className="px-4 py-3.5">Categoría / Marca</th>
                <th className="px-4 py-3.5">Precio</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Estado</th>
                <th className="px-4 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    Cargando inventario...
                  </td>
                </tr>
              ) : productosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No se encontraron productos con estos filtros.
                  </td>
                </tr>
              ) : (
                productosFiltrados.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {p.imagen_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveImageUrl(p.imagen_url)}
                            alt={p.nombre}
                            className="w-11 h-11 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                            <ImageIcon size={18} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 line-clamp-1">{p.nombre}</p>
                          <p className="text-xs font-mono text-slate-500 mt-0.5">SKU: {p.sku}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                        {p.category?.nombre || 'Sin categoría'}
                      </span>
                      {p.brand?.nombre && (
                        <p className="text-xs text-slate-500 mt-1">{p.brand.nombre}</p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {!p.mostrarPrecio ? (
                        <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                          A cotizar
                        </span>
                      ) : p.enOferta && p.precioOferta ? (
                        <div>
                          <span className="text-xs line-through text-slate-400 block">
                            S/ {Number(p.precio).toFixed(2)}
                          </span>
                          <span className="font-extrabold text-rose-600">
                            S/ {Number(p.precioOferta).toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <span className="font-extrabold text-slate-900">
                          S/ {Number(p.precio).toFixed(2)}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {p.stock <= 5 ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-lg">
                          <AlertTriangle size={13} /> {p.stock} uds.
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                          <Box size={13} className="text-slate-500" /> {p.stock} uds.
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${
                          p.estado
                            ? 'text-emerald-700 bg-emerald-100'
                            : 'text-slate-600 bg-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            p.estado ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                        />
                        {p.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => abrirModal(p)}
                          className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                          title="Editar producto"
                        >
                          <Edit size={16} />
                        </button>
                        {userRole === 'SUPER_ADMIN' &&
                          (p.estado ? (
                            <button
                              type="button"
                              onClick={() => cambiarEstadoProducto(p, false)}
                              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                              title="Desactivar producto"
                            >
                              <Trash2 size={16} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => cambiarEstadoProducto(p, true)}
                              className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer"
                              title="Reactivar producto"
                            >
                              <RotateCcw size={16} />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Edición */}
      {mostrarModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
              <h2 className="text-base font-extrabold text-slate-900">Editar Producto</h2>
              <button
                type="button"
                onClick={() => setMostrarModal(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto p-6">
              <form onSubmit={guardarCambios} className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-dashed border-slate-300 space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Imagen del Producto
                  </label>
                  <div className="flex items-center gap-4">
                    {formData.imagen_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveImageUrl(formData.imagen_url)}
                        alt="Preview"
                        className="w-16 h-16 object-contain rounded-xl border border-slate-200 bg-white p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-white flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 shrink-0">
                        <ImageIcon size={20} />
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={subirImagen}
                      disabled={subiendoImagen}
                      className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                    />
                  </div>
                  <input
                    type="text"
                    value={formData.imagen_url}
                    onChange={(e) => setFormData({ ...formData, imagen_url: e.target.value })}
                    placeholder="O pega URL directa (https://...)"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 bg-slate-50 focus:bg-white text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Descripción
                  </label>
                  <textarea
                    value={formData.descripcion}
                    onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                    rows={3}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 bg-slate-50 focus:bg-white text-sm resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Categoría
                    </label>
                    <select
                      value={formData.categoryId}
                      onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 bg-slate-50 text-sm"
                      required
                    >
                      <option value="" disabled>
                        Selecciona...
                      </option>
                      {categorias.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Marca (Opcional)
                    </label>
                    <select
                      value={formData.brandId}
                      onChange={(e) => setFormData({ ...formData, brandId: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 bg-slate-50 text-sm"
                    >
                      <option value="">Sin marca</option>
                      {marcas.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
                      <DollarSign size={13} /> Precio (S/)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={formData.precio}
                      onChange={(e) => setFormData({ ...formData, precio: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 bg-slate-50 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
                      <Box size={13} /> Stock
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.stock}
                      onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 bg-slate-50 text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.enOferta}
                      onChange={(e) => setFormData({ ...formData, enOferta: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm font-bold text-slate-800">Producto en Oferta</span>
                  </label>

                  {formData.enOferta && (
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="Precio de oferta (S/)"
                      value={formData.precioOferta}
                      onChange={(e) => setFormData({ ...formData, precioOferta: e.target.value })}
                      className="w-full px-3.5 py-2 border border-rose-200 rounded-xl text-rose-900 bg-rose-50 text-sm font-bold"
                      required
                    />
                  )}

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.mostrarPrecio}
                      onChange={(e) => setFormData({ ...formData, mostrarPrecio: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm font-bold text-slate-800">
                      Mostrar precio al público
                    </span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.estado}
                      onChange={(e) => setFormData({ ...formData, estado: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm font-bold text-slate-800">
                      Visible en tienda (Activo)
                    </span>
                  </label>
                </div>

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
                    disabled={subiendoImagen || guardando}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-xl shadow-sm cursor-pointer"
                  >
                    <CheckCircle2 size={16} />
                    {guardando ? 'Guardando...' : 'Guardar Cambios'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <BulkUploadModal
        isOpen={mostrarBulkModal}
        onClose={() => setMostrarBulkModal(false)}
        onSuccess={() => {
          showToast('Importación masiva completada.', 'success');
          cargarTodo();
        }}
      />

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
