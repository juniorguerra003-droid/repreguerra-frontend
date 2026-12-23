'use client';

import { useState, useEffect, FormEvent } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import {
  ADMIN_API_URL,
  clearAdminSession,
  extractApiError,
  isAdminRoleAllowed,
  setAdminSession,
} from '@/lib/adminAuth';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === '1') {
        setErrorMsg('Tu sesión expiró. Por favor inicia sesión nuevamente.');
      }
    }
  }, []);

  const iniciarSesion = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCargando(true);

    try {
      const respuesta = await fetch(`${ADMIN_API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!respuesta.ok) {
        const msg = await extractApiError(respuesta, 'Credenciales inválidas');
        setErrorMsg(msg);
        return;
      }

      const data = await respuesta.json();
      const user = data?.data?.user;
      const token = data?.data?.token;

      if (!token || !user || !isAdminRoleAllowed(user.rol)) {
        clearAdminSession();
        setErrorMsg('Esta cuenta no tiene permisos para acceder al panel administrativo.');
        return;
      }

      setAdminSession(token, user);
      const destino = user.rol === 'SUPER_ADMIN' ? '/admin' : '/admin/productos';
      window.location.replace(destino);
    } catch {
      setErrorMsg(`No se pudo conectar con el servidor (${ADMIN_API_URL}).`);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            Volver a la tienda
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-widest text-blue-400">
            Acceso Restringido
          </span>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-700 to-blue-900 px-8 py-7 text-white">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center mb-4">
              <ShieldCheck size={24} className="text-white" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Panel Administrativo
            </h1>
            <p className="text-sm text-blue-100 mt-1">
              Representaciones Guerra S.A.C. · Gestión interna
            </p>
          </div>

          <form onSubmit={iniciarSesion} className="p-8 space-y-5">
            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
              >
                <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Correo corporativo
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                  placeholder="admin@repreguerra.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Contraseña
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {cargando ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Verificando acceso...
                </>
              ) : (
                <>
                  Ingresar al panel
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
