'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import {
  clearAdminSession,
  getAdminToken,
  getAdminUser,
  isAdminRoleAllowed,
} from '@/lib/adminAuth';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/admin/login';

  const [authState, setAuthState] = useState<'checking' | 'authorized' | 'unauthorized'>(
    isLoginPage ? 'authorized' : 'checking'
  );

  useEffect(() => {
    const token = getAdminToken();
    const user = getAdminUser();
    const hasValidAdminSession = Boolean(token && user && isAdminRoleAllowed(user.rol));

    if (isLoginPage) {
      if (hasValidAdminSession) {
        const destination = user?.rol === 'SUPER_ADMIN' ? '/admin' : '/admin/productos';
        router.replace(destination);
      } else {
        setAuthState('authorized');
      }
      return;
    }

    if (!hasValidAdminSession) {
      clearAdminSession();
      setAuthState('unauthorized');
      router.replace('/admin/login');
      return;
    }

    // Proteger rutas exclusivas de SUPER_ADMIN en el cliente
    if ((pathname === '/admin' || pathname.startsWith('/admin/usuarios')) && user?.rol !== 'SUPER_ADMIN') {
      router.replace('/admin/productos');
      return;
    }

    setAuthState('authorized');
  }, [pathname, isLoginPage, router]);

  if (isLoginPage) {
    return <div className="min-h-screen bg-slate-50">{children}</div>;
  }

  if (authState !== 'authorized') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center animate-pulse">
          <ShieldCheck size={24} />
        </div>
        <p className="text-sm font-semibold">Verificando sesión administrativa...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col lg:flex-row">
      <AdminSidebar />
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
