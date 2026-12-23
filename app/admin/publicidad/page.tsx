'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
} from 'lucide-react';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import { adminFetch, extractApiError } from '@/lib/adminAuth';
import { getSupabaseClient } from '@/lib/supabaseClient';

const BUCKET = 'banners';

interface Banner {
  id: string;
  titulo: string;
  imagen_url: string;
  enlace_opcional: string | null;
  activo: boolean;
  orden: number;
  createdAt: string;
}

export default function AdminPublicidadPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);

  const [titulo, setTitulo] = useState('');
  const [imagenUrl, setImagenUrl] = useState('');
  const [enlace, setEnlace] = useState('');
  const [orden, setOrden] = useState<number>(0);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toasts, showToast, dismissToast } = useAdminToast();

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/banners/admin');
      if (res.ok) {
        const data = await res.json();
        setBanners(data.data || []);
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudieron cargar los banners'), 'error');
      }
    } catch {
      showToast('Error al conectar con el servidor de banners.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Solo se permiten imágenes (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('La imagen no puede superar los 5 MB.');
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setUploadError('Configura Supabase en .env.local para subir banners.');
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `banner-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(fileName, file, { cacheControl: '3600', upsert: false });

      if (error) throw new Error(error.message);
      const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(fileName);
      setImagenUrl(urlData.publicUrl);
      showToast('Imagen subida al bucket de banners.', 'success');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error al subir la imagen');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) {
      showToast('El título del banner es obligatorio.', 'error');
      return;
    }
    if (!imagenUrl.trim()) {
      showToast('Debes subir una imagen o ingresar una URL.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminFetch('/api/banners/admin', {
        method: 'POST',
        body: JSON.stringify({
          titulo: titulo.trim(),
          imagen_url: imagenUrl.trim(),
          enlace_opcional: enlace.trim() || null,
          orden: Number(orden) || 0,
        }),
      });

      if (res.ok) {
        setTitulo('');
        setImagenUrl('');
        setEnlace('');
        setOrden(0);
        showToast('Banner creado y activado.', 'success');
        fetchBanners();
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo crear el banner'), 'error');
      }
    } catch {
      showToast('Error de red al guardar el banner.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActivo = async (banner: Banner) => {
    setTogglingId(banner.id);
    try {
      const res = await adminFetch(`/api/banners/admin/${banner.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ activo: !banner.activo }),
      });
      if (res.ok) {
        setBanners((prev) =>
          prev.map((b) => (b.id === banner.id ? { ...b, activo: !banner.activo } : b))
        );
        showToast(
          !banner.activo ? 'Banner activado en portada.' : 'Banner ocultado de portada.',
          'success'
        );
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo actualizar el banner'), 'error');
      }
    } catch {
      showToast('Error de red al cambiar visibilidad.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (banner: Banner) => {
    setDeletingId(banner.id);
    try {
      const res = await adminFetch(`/api/banners/admin/${banner.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setBanners((prev) => prev.filter((b) => b.id !== banner.id));
        showToast('Banner eliminado.', 'success');
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo eliminar el banner'), 'error');
      }
    } catch {
      showToast('Error de red al eliminar el banner.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        badge="Campañas y Portada"
        title="Gestión de Banners"
        description="Publica y ordena las piezas gráficas del carrusel principal de la tienda."
      />

      <div className="flex flex-col xl:flex-row items-start gap-6">
        {/* Formulario */}
        <section className="w-full xl:w-[400px] shrink-0 bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 mb-5">
            <Plus size={18} className="text-blue-600" />
            Nuevo Banner Publicitario
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Imagen del Banner *
              </label>

              {imagenUrl ? (
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-[16/7] bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagenUrl}
                    alt="Vista previa banner"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImagenUrl('')}
                    className="absolute top-2.5 right-2.5 bg-slate-950/75 hover:bg-slate-950 text-white text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    Cambiar
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50 hover:bg-blue-50/30"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f);
                    }}
                  />
                  {uploading ? (
                    <div className="flex flex-col items-center gap-2 text-blue-600">
                      <Loader2 size={24} className="animate-spin" />
                      <p className="text-xs font-bold">Subiendo al bucket {BUCKET}...</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Upload size={18} />
                      </div>
                      <p className="text-xs font-bold text-slate-700">
                        Haz clic para subir imagen
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Recomendado 1600x520 px · PNG/JPG/WebP
                      </p>
                    </div>
                  )}
                </div>
              )}

              {uploadError && (
                <div className="flex items-center gap-1.5 text-xs text-rose-600 font-medium">
                  <AlertCircle size={13} />
                  {uploadError}
                </div>
              )}

              <input
                type="url"
                value={imagenUrl}
                onChange={(e) => setImagenUrl(e.target.value)}
                placeholder="O pega URL directa (https://...)"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 text-slate-900 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Título de Campaña *
              </label>
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej: Cámaras Hikvision con 20% Dscto."
                required
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 text-slate-900 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Enlace destino
                </label>
                <input
                  type="text"
                  value={enlace}
                  onChange={(e) => setEnlace(e.target.value)}
                  placeholder="/#catalogo"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 text-slate-900 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Orden
                </label>
                <input
                  type="number"
                  min={0}
                  value={orden}
                  onChange={(e) => setOrden(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 text-slate-900 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Publicando...
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  Publicar Banner
                </>
              )}
            </button>
          </form>
        </section>

        {/* Lista de Banners */}
        <section className="w-full flex-1 min-w-0 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              Banners Registrados ({banners.length})
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {banners.filter((b) => b.activo).length} visibles en portada
            </span>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse flex gap-4"
                >
                  <div className="w-40 h-20 bg-slate-100 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 bg-slate-100 rounded w-1/2" />
                    <div className="h-3 bg-slate-100 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : banners.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <ImageIcon size={22} />
              </div>
              <p className="text-sm font-bold text-slate-800">No hay banners registrados</p>
              <p className="text-xs text-slate-500 mt-1">
                Sube el primer banner para activarlo en el carrusel principal.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {banners.map((banner) => (
                <div
                  key={banner.id}
                  className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${
                    banner.activo
                      ? 'border-slate-200'
                      : 'border-slate-200 bg-slate-50/70 opacity-75'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row">
                    <div className="sm:w-56 aspect-[16/9] sm:aspect-auto bg-slate-100 shrink-0 relative overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={banner.imagen_url}
                        alt={banner.titulo}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          banner.activo
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {banner.activo ? <Eye size={10} /> : <EyeOff size={10} />}
                        {banner.activo ? 'Activo' : 'Oculto'}
                      </span>
                    </div>

                    <div className="flex-1 p-4 flex flex-col justify-between gap-3 min-w-0">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-slate-900 text-sm line-clamp-1">
                            {banner.titulo}
                          </h3>
                          <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md shrink-0">
                            Orden #{banner.orden}
                          </span>
                        </div>

                        {banner.enlace_opcional && (
                          <p className="text-xs text-blue-600 mt-1 flex items-center gap-1 truncate">
                            <ExternalLink size={12} /> {banner.enlace_opcional}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 mt-1">
                          Creado el{' '}
                          {new Date(banner.createdAt).toLocaleDateString('es-PE', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => toggleActivo(banner)}
                          disabled={togglingId === banner.id}
                          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl transition-colors cursor-pointer ${
                            banner.activo
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          }`}
                        >
                          {togglingId === banner.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : banner.activo ? (
                            <ToggleRight size={15} />
                          ) : (
                            <ToggleLeft size={15} />
                          )}
                          {banner.activo ? 'Ocultar' : 'Activar'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(banner)}
                          disabled={deletingId === banner.id}
                          className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                        >
                          {deletingId === banner.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Trash2 size={13} />
                          )}
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
