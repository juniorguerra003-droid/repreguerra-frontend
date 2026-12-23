'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowRight, ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const LocationMapPicker = dynamic(() => import('@/components/LocationMapPicker'), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full rounded-xl border border-slate-200 bg-slate-100 animate-pulse flex items-center justify-center text-xs font-semibold text-slate-400">
      Cargando mapa interactivo...
    </div>
  ),
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

type SectionKey = 'DATOS' | 'DIRECCION' | 'SEGURIDAD';

export default function ProfilePage() {
  const { user, isHydrated, token, updateUser, logout } = useAuth();
  const router = useRouter();

  const [activeSection, setActiveSection] = useState<SectionKey>('DATOS');
  const [fetchingProfile, setFetchingProfile] = useState(true);

  // Estado formulario Datos + Dirección
  const [profileForm, setProfileForm] = useState({
    nombre_completo: '',
    tipo_documento: 'DNI' as 'DNI' | 'RUC',
    num_documento: '',
    telefono: '',
    direccion_defecto: '',
    distrito_ciudad: '',
    referencia_envio: '',
    mapa_lat: null as number | null,
    mapa_lng: null as number | null,
  });

  const [showMapPanel, setShowMapPanel] = useState(false);
  const [ordersCount, setOrdersCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Estado formulario Contraseña
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Redirigir si no hay sesión
  useEffect(() => {
    if (isHydrated && !user) {
      router.replace('/login');
    }
  }, [user, isHydrated, router]);

  // Cargar datos completos desde GET /api/auth/profile
  useEffect(() => {
    if (!isHydrated || !token) return;
    let cancelled = false;

    async function loadProfile() {
      setFetchingProfile(true);
      try {
        const res = await fetch(`${API_BASE}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (!cancelled && res.ok && json.success && json.data) {
          const d = json.data;
          setProfileForm({
            nombre_completo: d.nombre_completo || d.nombre || '',
            tipo_documento: d.tipo_documento === 'RUC' ? 'RUC' : 'DNI',
            num_documento: d.num_documento || '',
            telefono: d.telefono || '',
            direccion_defecto: d.direccion_defecto || '',
            distrito_ciudad: d.distrito_ciudad || '',
            referencia_envio: d.referencia_envio || '',
            mapa_lat: typeof d.mapa_lat === 'number' ? d.mapa_lat : null,
            mapa_lng: typeof d.mapa_lng === 'number' ? d.mapa_lng : null,
          });
          if (typeof d.mapa_lat === 'number' && typeof d.mapa_lng === 'number') {
            setShowMapPanel(true);
          }
          setOrdersCount(d.ordersCount ?? 0);
          setWishlistCount(d.wishlistCount ?? 0);
          updateUser({
            nombre: d.nombre_completo || d.nombre,
            nombre_completo: d.nombre_completo || d.nombre,
            tipo_documento: d.tipo_documento,
            num_documento: d.num_documento,
            telefono: d.telefono,
            direccion_defecto: d.direccion_defecto,
            distrito_ciudad: d.distrito_ciudad,
            referencia_envio: d.referencia_envio,
            mapa_lat: d.mapa_lat,
            mapa_lng: d.mapa_lng,
          });
        }
      } catch {
        // Fallback a datos locales en AuthContext si falla red
        if (!cancelled && user) {
          setProfileForm((prev) => ({
            ...prev,
            nombre_completo: user.nombre || '',
            telefono: user.telefono || '',
            direccion_defecto: user.direccion_defecto || '',
          }));
        }
      } finally {
        if (!cancelled) setFetchingProfile(false);
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, token]);

  if (!isHydrated || !user) {
    return (
      <main className="min-h-[60vh] bg-gradient-to-b from-[#e8f0fe] via-[#f1f5fc] to-[#edf2fa] flex items-center justify-center">
        <div className="h-8 w-40 rounded-lg bg-slate-200/80 animate-pulse" />
      </main>
    );
  }

  const initials = (profileForm.nombre_completo || user.nombre || 'RG')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const guardarPerfil = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);

    if (profileForm.nombre_completo.trim().length < 3) {
      setProfileMsg({ type: 'err', text: 'El nombre debe tener al menos 3 caracteres.' });
      return;
    }
    if (profileForm.tipo_documento === 'RUC' && profileForm.num_documento.trim().length !== 11) {
      setProfileMsg({ type: 'err', text: 'El RUC debe tener exactamente 11 dígitos.' });
      return;
    }
    if (profileForm.tipo_documento === 'DNI' && profileForm.num_documento.trim().length < 8) {
      setProfileMsg({ type: 'err', text: 'El DNI debe tener al menos 8 dígitos.' });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre_completo: profileForm.nombre_completo.trim(),
          tipo_documento: profileForm.tipo_documento,
          num_documento: profileForm.num_documento.trim(),
          telefono: profileForm.telefono.trim() || null,
          direccion_defecto: profileForm.direccion_defecto.trim() || null,
          distrito_ciudad: profileForm.distrito_ciudad.trim() || null,
          referencia_envio: profileForm.referencia_envio.trim() || null,
          mapa_lat: profileForm.mapa_lat,
          mapa_lng: profileForm.mapa_lng,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'No se pudieron guardar los cambios.');
      }

      const d = json.data;
      updateUser({
        nombre: d.nombre_completo || d.nombre,
        nombre_completo: d.nombre_completo || d.nombre,
        tipo_documento: d.tipo_documento,
        num_documento: d.num_documento,
        telefono: d.telefono,
        direccion_defecto: d.direccion_defecto,
        distrito_ciudad: d.distrito_ciudad,
        referencia_envio: d.referencia_envio,
        mapa_lat: d.mapa_lat,
        mapa_lng: d.mapa_lng,
      });

      setProfileMsg({ type: 'ok', text: 'Datos actualizados correctamente en tu cuenta.' });
    } catch (err: any) {
      setProfileMsg({ type: 'err', text: err.message || 'Error al actualizar el perfil.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const cambiarPassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);

    if (pwdForm.newPassword.length < 6) {
      setPwdMsg({ type: 'err', text: 'La nueva contraseña debe tener mínimo 6 caracteres.' });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdMsg({ type: 'err', text: 'La confirmación no coincide con la nueva contraseña.' });
      return;
    }

    setSavingPwd(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/password`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'No se pudo actualizar la contraseña.');
      }

      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdMsg({ type: 'ok', text: 'Contraseña actualizada correctamente.' });
    } catch (err: any) {
      setPwdMsg({ type: 'err', text: err.message || 'Error al cambiar la contraseña.' });
    } finally {
      setSavingPwd(false);
    }
  };

  const hasSavedPin =
    profileForm.mapa_lat !== null && profileForm.mapa_lng !== null;

  return (
    <main className="relative flex-1 overflow-hidden bg-gradient-to-b from-[#e8f0fe] via-[#f1f5fc] to-[#edf2fa]">
      {/* Textura arquitectónica sutil idéntica a Mis Pedidos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-55 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:22px_22px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-80 w-[34rem] -translate-x-1/2 rounded-full bg-blue-500/12 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 pt-10 pb-24">
        {/* Cabecera editorial */}
        <header className="mb-8 border-b border-slate-200/80 pb-6">
          <p className="inline-flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-blue-700">
            <span className="h-[2px] w-6 rounded-full bg-blue-600" />
            Mi cuenta
          </p>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-black tracking-tight text-[#0B1E59]">
            Configuración de Perfil
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Administra tus datos de facturación, tu dirección de despacho y la seguridad de tu cuenta.
          </p>
        </header>

        {/* Layout Opción 1: Menú Lateral + Panel Principal */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* COLUMNA IZQUIERDA: Ficha y Menú Lateral */}
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_12px_28px_-18px_rgba(15,23,42,0.12)] space-y-5">
            {/* Identidad resumida */}
            <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0B1E59] font-mono text-sm font-black text-white">
                {initials || 'RG'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-slate-900">
                  {profileForm.nombre_completo || user.nombre}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
                <span className="mt-1.5 inline-block rounded-md border border-blue-200/80 bg-blue-50/80 px-2 py-0.5 text-[11px] font-bold text-[#0B1E59]">
                  {profileForm.tipo_documento === 'RUC'
                    ? 'RUC · Factura F001'
                    : 'DNI · Boleta B001'}
                </span>
              </div>
            </div>

            {/* Navegación de secciones */}
            <nav aria-label="Secciones del perfil" className="space-y-1">
              {(
                [
                  {
                    id: 'DATOS',
                    code: '01',
                    label: 'Datos y Documento',
                    sub: 'Identidad, DNI/RUC y teléfono',
                  },
                  {
                    id: 'DIRECCION',
                    code: '02',
                    label: 'Dirección de Entrega',
                    sub: hasSavedPin ? 'Con pin en mapa guardado' : 'Domicilio y mapa opcional',
                  },
                  {
                    id: 'SEGURIDAD',
                    code: '03',
                    label: 'Cambiar Contraseña',
                    sub: 'Credenciales de acceso',
                  },
                ] as const
              ).map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setProfileMsg(null);
                      setPwdMsg(null);
                    }}
                    className={`w-full text-left rounded-xl px-3.5 py-2.5 transition cursor-pointer ${
                      active
                        ? 'bg-blue-50/90 border-l-[3px] border-blue-600 text-[#0B1E59]'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-[11px] font-bold ${
                          active ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      >
                        {item.code}
                      </span>
                      <span className="text-xs font-extrabold">{item.label}</span>
                    </div>
                    <p className="pl-5 text-[11px] text-slate-400 mt-0.5">{item.sub}</p>
                  </button>
                );
              })}
            </nav>

            {/* Accesos directos a actividad del cliente */}
            <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
              <Link
                href="/mis-pedidos"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 font-bold text-slate-800 transition hover:border-blue-300 hover:bg-white hover:text-blue-700"
              >
                <span>Mis Pedidos</span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-blue-700">
                  {ordersCount} <ArrowRight size={13} />
                </span>
              </Link>

              <Link
                href="/favoritos"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 font-bold text-slate-800 transition hover:border-blue-300 hover:bg-white hover:text-blue-700"
              >
                <span>Mis Favoritos</span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-blue-700">
                  {wishlistCount} <ArrowRight size={13} />
                </span>
              </Link>
            </div>
          </aside>

          {/* COLUMNA DERECHA: Contenido de la sección activa */}
          <section className="lg:col-span-8 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_12px_28px_-18px_rgba(15,23,42,0.12)]">
            {fetchingProfile ? (
              <div className="space-y-4 py-6">
                <div className="h-5 w-48 rounded bg-slate-200/70 animate-pulse" />
                <div className="h-11 w-full rounded-xl bg-slate-100 animate-pulse" />
                <div className="h-11 w-full rounded-xl bg-slate-100 animate-pulse" />
              </div>
            ) : activeSection === 'DATOS' ? (
              <form onSubmit={guardarPerfil} className="space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-blue-600">
                      Sección 01
                    </p>
                    <h2 className="text-lg font-extrabold text-[#0B1E59]">
                      Datos de Cuenta y Facturación
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">
                    Usado en tus Boletas y Facturas PDF
                  </span>
                </div>

                {profileMsg && (
                  <div
                    role="status"
                    className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                      profileMsg.type === 'ok'
                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
                        : 'border-rose-200 bg-rose-50/80 text-rose-900'
                    }`}
                  >
                    {profileMsg.text}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="nombre_completo"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      {profileForm.tipo_documento === 'RUC'
                        ? 'Nombre Completo o Razón Social *'
                        : 'Nombre Completo *'}
                    </label>
                    <input
                      id="nombre_completo"
                      type="text"
                      value={profileForm.nombre_completo}
                      onChange={(e) =>
                        setProfileForm((f) => ({ ...f, nombre_completo: e.target.value }))
                      }
                      placeholder="Ej. Juan García López o Inversiones del Sur S.A.C."
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="tipo_documento"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Tipo de Documento *
                    </label>
                    <select
                      id="tipo_documento"
                      value={profileForm.tipo_documento}
                      onChange={(e) =>
                        setProfileForm((f) => ({
                          ...f,
                          tipo_documento: e.target.value as 'DNI' | 'RUC',
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                    >
                      <option value="DNI">DNI — Boleta Electrónica (B001)</option>
                      <option value="RUC">RUC — Factura Electrónica (F001)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="num_documento"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Número de {profileForm.tipo_documento} *
                    </label>
                    <input
                      id="num_documento"
                      type="text"
                      value={profileForm.num_documento}
                      onChange={(e) =>
                        setProfileForm((f) => ({
                          ...f,
                          num_documento: e.target.value.replace(/\D/g, ''),
                        }))
                      }
                      maxLength={profileForm.tipo_documento === 'RUC' ? 11 : 12}
                      placeholder={
                        profileForm.tipo_documento === 'RUC'
                          ? '20601234567 (11 dígitos)'
                          : '72345678 (8 dígitos)'
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="telefono"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Teléfono / WhatsApp
                    </label>
                    <input
                      id="telefono"
                      type="tel"
                      value={profileForm.telefono}
                      onChange={(e) =>
                        setProfileForm((f) => ({ ...f, telefono: e.target.value }))
                      }
                      placeholder="Ej. 998 264 982"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                      Correo de la Cuenta
                    </label>
                    <input
                      type="email"
                      value={user.email}
                      readOnly
                      disabled
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveSection('DIRECCION')}
                    className="text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    Ir a Dirección de Entrega &rarr;
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition cursor-pointer"
                  >
                    {savingProfile ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                </div>
              </form>
            ) : activeSection === 'DIRECCION' ? (
              <form onSubmit={guardarPerfil} className="space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-blue-600">
                      Sección 02
                    </p>
                    <h2 className="text-lg font-extrabold text-[#0B1E59]">
                      Dirección de Despacho
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">
                    Autocompleta el formulario de Checkout
                  </span>
                </div>

                {profileMsg && (
                  <div
                    role="status"
                    className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                      profileMsg.type === 'ok'
                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
                        : 'border-rose-200 bg-rose-50/80 text-rose-900'
                    }`}
                  >
                    {profileMsg.text}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="direccion_defecto"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Dirección (Calle / Av. / Jr., Número, Interior)
                    </label>
                    <input
                      id="direccion_defecto"
                      type="text"
                      value={profileForm.direccion_defecto}
                      onChange={(e) =>
                        setProfileForm((f) => ({ ...f, direccion_defecto: e.target.value }))
                      }
                      placeholder="Ej. Av. Argentina 1450, Dpto. 201"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="distrito_ciudad"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Distrito / Provincia
                    </label>
                    <input
                      id="distrito_ciudad"
                      type="text"
                      value={profileForm.distrito_ciudad}
                      onChange={(e) =>
                        setProfileForm((f) => ({ ...f, distrito_ciudad: e.target.value }))
                      }
                      placeholder="Ej. Cercado de Lima, Lima"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="referencia_envio"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Referencia de Entrega (Opcional)
                    </label>
                    <input
                      id="referencia_envio"
                      type="text"
                      value={profileForm.referencia_envio}
                      onChange={(e) =>
                        setProfileForm((f) => ({ ...f, referencia_envio: e.target.value }))
                      }
                      placeholder="Ej. Frente a planta industrial, portón azul"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                    />
                  </div>
                </div>

                {/* Bloque de Mapa Opcional */}
                <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-extrabold text-slate-900">
                          Ubicación precisa en Mapa
                        </p>
                        <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Opcional
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Si deseas mayor precisión para el motorizado o transporte, puedes marcar tu punto exacto. No es obligatorio.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowMapPanel((v) => !v)}
                      className="rounded-xl border border-slate-200 bg-white hover:border-blue-300 px-3.5 py-2 text-xs font-bold text-[#0B1E59] transition cursor-pointer shrink-0"
                    >
                      {showMapPanel
                        ? 'Ocultar mapa'
                        : hasSavedPin
                          ? 'Editar punto en mapa'
                          : 'Marcar en el mapa'}
                    </button>
                  </div>

                  {!showMapPanel && hasSavedPin && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/70 bg-white px-3.5 py-2.5 text-xs">
                      <span className="font-mono font-semibold text-slate-700">
                        Coordenadas guardadas: {profileForm.mapa_lat?.toFixed(5)},{' '}
                        {profileForm.mapa_lng?.toFixed(5)}
                      </span>
                      <a
                        href={`https://www.google.com/maps?q=${profileForm.mapa_lat},${profileForm.mapa_lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-blue-700 hover:text-blue-900"
                      >
                        Ver en Google Maps <ArrowUpRight size={13} />
                      </a>
                    </div>
                  )}

                  {showMapPanel && (
                    <div className="pt-2">
                      <LocationMapPicker
                        lat={profileForm.mapa_lat}
                        lng={profileForm.mapa_lng}
                        defaultQuery={
                          [profileForm.direccion_defecto, profileForm.distrito_ciudad]
                            .filter(Boolean)
                            .join(', ')
                        }
                        onChange={(nextLat, nextLng) =>
                          setProfileForm((f) => ({
                            ...f,
                            mapa_lat: nextLat,
                            mapa_lng: nextLng,
                          }))
                        }
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-5">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition cursor-pointer"
                  >
                    {savingProfile ? 'Guardando dirección...' : 'Guardar dirección'}
                  </button>
                </div>
              </form>
            ) : (
              /* SECCIÓN 03: SEGURIDAD Y CONTRASEÑA */
              <form onSubmit={cambiarPassword} className="space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-blue-600">
                      Sección 03
                    </p>
                    <h2 className="text-lg font-extrabold text-[#0B1E59]">
                      Seguridad y Contraseña
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">Protección de acceso</span>
                </div>

                {pwdMsg && (
                  <div
                    role="status"
                    className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                      pwdMsg.type === 'ok'
                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
                        : 'border-rose-200 bg-rose-50/80 text-rose-900'
                    }`}
                  >
                    {pwdMsg.text}
                  </div>
                )}

                <div className="space-y-4 max-w-md">
                  <div>
                    <label
                      htmlFor="currentPassword"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Contraseña actual *
                    </label>
                    <div className="relative">
                      <input
                        id="currentPassword"
                        type={showCurrentPwd ? 'text' : 'password'}
                        value={pwdForm.currentPassword}
                        onChange={(e) =>
                          setPwdForm((f) => ({ ...f, currentPassword: e.target.value }))
                        }
                        placeholder="Ingresa tu clave actual"
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPwd((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        aria-label="Mostrar u ocultar contraseña actual"
                      >
                        {showCurrentPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="newPassword"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Nueva contraseña *
                    </label>
                    <div className="relative">
                      <input
                        id="newPassword"
                        type={showNewPwd ? 'text' : 'password'}
                        value={pwdForm.newPassword}
                        onChange={(e) =>
                          setPwdForm((f) => ({ ...f, newPassword: e.target.value }))
                        }
                        placeholder="Mínimo 6 caracteres"
                        minLength={6}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPwd((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        aria-label="Mostrar u ocultar nueva contraseña"
                      >
                        {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Confirmar nueva contraseña *
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      value={pwdForm.confirmPassword}
                      onChange={(e) =>
                        setPwdForm((f) => ({ ...f, confirmPassword: e.target.value }))
                      }
                      placeholder="Repite la nueva contraseña"
                      minLength={6}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10"
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      router.push('/');
                    }}
                    className="text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                  >
                    Cerrar sesión en este navegador
                  </button>

                  <button
                    type="submit"
                    disabled={savingPwd}
                    className="rounded-xl bg-[#0B1E59] hover:bg-blue-900 disabled:opacity-50 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition cursor-pointer"
                  >
                    {savingPwd ? 'Actualizando...' : 'Actualizar contraseña'}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
