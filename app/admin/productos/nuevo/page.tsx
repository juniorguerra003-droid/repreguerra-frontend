'use client';

import { useState, useEffect, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Image as ImageIcon, PlusCircle, CheckCircle2 } from 'lucide-react';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import { adminFetch, extractApiError, resolveImageUrl } from '@/lib/adminAuth';
import { getSupabaseClient } from '@/lib/supabaseClient';

interface Categoria {
  id: string;
  nombre: string;
}

interface Marca {
  id: string;
  nombre: string;
}

export default function NuevoProductoPage() {
  const router = useRouter();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [cargando, setCargando] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);

  const [form, setForm] = useState({
    nombre: '',
    sku: '',
    descripcion: '',
    precio: '',
    enOferta: false,
    precioOferta: '',
    mostrarPrecio: true,
    stock: '0',
    categoryId: '',
    brandId: '',
    imagenUrl: '',
  });

  const { toasts, showToast, dismissToast } = useAdminToast();

  useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          adminFetch('/api/categories'),
          adminFetch('/api/brands'),
        ]);
        if (catRes.ok) {
          const d = await catRes.json();
          if (d.success) setCategorias(d.data || []);
        }
        if (brandRes.ok) {
          const d = await brandRes.json();
          if (d.success) setMarcas(d.data || []);
        }
      } catch {
        showToast('No se pudieron cargar categorías y marcas.', 'error');
      }
    };
    cargarCatalogos();
  }, [showToast]);

  const subirImagen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const supabase = getSupabaseClient();
    if (!supabase) {
      showToast('Supabase no está configurado en .env.local.', 'error');
      return;
    }

    setSubiendoImagen(true);
    try {
      const ext = file.name.split('.').pop();
      const filePath = `productos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('productos').upload(filePath, file);
      if (error) {
        showToast(`Error al subir imagen: ${error.message}`, 'error');
        return;
      }
      const { data } = supabase.storage.from('productos').getPublicUrl(filePath);
      setForm((prev) => ({ ...prev, imagenUrl: data.publicUrl }));
      showToast('Imagen subida correctamente.', 'success');
    } catch {
      showToast('Error inesperado al subir imagen.', 'error');
    } finally {
      setSubiendoImagen(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const precioNum = Number(form.precio);
    const stockNum = Number(form.stock);
    const ofertaNum = form.enOferta && form.precioOferta ? Number(form.precioOferta) : null;

    if (Number.isNaN(precioNum) || precioNum <= 0) {
      showToast('Ingresa un precio válido mayor a 0.', 'error');
      return;
    }
    if (form.enOferta && (!ofertaNum || ofertaNum <= 0 || ofertaNum >= precioNum)) {
      showToast('El precio de oferta debe ser menor al precio normal.', 'error');
      return;
    }

    setCargando(true);
    try {
      const res = await adminFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          nombre: form.nombre.trim(),
          sku: form.sku.trim(),
          descripcion: form.descripcion.trim() || null,
          precio: precioNum,
          enOferta: form.enOferta,
          precioOferta: ofertaNum,
          mostrarPrecio: form.mostrarPrecio,
          stock: stockNum,
          categoryId: form.categoryId,
          brandId: form.brandId || null,
          imagen_url: form.imagenUrl.trim(),
          estado: true,
        }),
      });

      if (res.ok) {
        showToast('Producto registrado correctamente.', 'success');
        setTimeout(() => router.push('/admin/productos'), 700);
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo crear el producto'), 'error');
      }
    } catch {
      showToast('Error de red al crear el producto.', 'error');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <AdminPageHeader
        badge="Nuevo Registro"
        title="Crear Producto"
        description="Completa los datos técnicos, categoría, marca y fotografía del equipo."
        actions={
          <Link
            href="/admin/productos"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Volver al listado
          </Link>
        }
      />

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5"
      >
        {/* Subida de imagen */}
        <div className="bg-slate-50 p-5 rounded-2xl border border-dashed border-slate-300 space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Fotografía del Producto
          </label>
          <div className="flex items-center gap-4">
            {form.imagenUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolveImageUrl(form.imagenUrl)}
                alt="Preview"
                className="w-20 h-20 object-contain rounded-xl border border-slate-200 bg-white p-1 shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                <ImageIcon size={24} />
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={subirImagen}
              disabled={subiendoImagen}
              className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>
          <input
            type="text"
            placeholder="O pega una URL de imagen (https://...)"
            value={form.imagenUrl}
            onChange={(e) => setForm({ ...form, imagenUrl: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Nombre del producto *
            </label>
            <input
              type="text"
              placeholder="Ej: Cámara Bullet IP 4MP Hikvision"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              SKU *
            </label>
            <input
              type="text"
              placeholder="HIK-CAM-04"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white font-mono"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            Descripción
          </label>
          <textarea
            rows={3}
            placeholder="Especificaciones técnicas principales..."
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Categoría *
            </label>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
              required
            >
              <option value="" disabled>
                Selecciona una categoría...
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
              value={form.brandId}
              onChange={(e) => setForm({ ...form, brandId: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Precio Base (S/) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="150.00"
              value={form.precio}
              onChange={(e) => setForm({ ...form, precio: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Stock Inicial *
            </label>
            <input
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
              required
            />
          </div>
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.enOferta}
              onChange={(e) => setForm({ ...form, enOferta: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-sm font-bold text-slate-800">Activar precio de oferta</span>
          </label>

          {form.enOferta && (
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Precio de oferta (S/)"
              value={form.precioOferta}
              onChange={(e) => setForm({ ...form, precioOferta: e.target.value })}
              className="w-full px-3.5 py-2 border border-rose-200 rounded-xl text-sm font-bold text-rose-900 bg-rose-50"
              required
            />
          )}

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.mostrarPrecio}
              onChange={(e) => setForm({ ...form, mostrarPrecio: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-sm font-bold text-slate-800">
              Mostrar precio público (desactivar para modo cotización)
            </span>
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            href="/admin/productos"
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={cargando || subiendoImagen}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-bold shadow-sm cursor-pointer"
          >
            {cargando ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <PlusCircle size={16} />
                Guardar Producto
                <CheckCircle2 size={16} className="hidden" />
              </>
            )}
          </button>
        </div>
      </form>

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
