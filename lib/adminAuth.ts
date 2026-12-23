'use client';

export const ADMIN_API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
export const ADMIN_ALLOWED_ROLES = ['SUPER_ADMIN', 'VENDEDOR', 'ALMACEN'] as const;

export type AdminRole = (typeof ADMIN_ALLOWED_ROLES)[number] | string;

export interface AdminUser {
  id: string;
  nombre: string;
  email: string;
  rol: AdminRole;
}

const TOKEN_KEY = 'adminToken';
const USER_KEY = 'adminUser';

export function isAdminRoleAllowed(rol?: string | null): boolean {
  return Boolean(rol && (ADMIN_ALLOWED_ROLES as readonly string[]).includes(rol));
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem(TOKEN_KEY);
  return token && token.trim().length > 0 ? token : null;
}

export function getAdminUser(): AdminUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AdminUser;
    return parsed && typeof parsed.email === 'string' ? parsed : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function setAdminSession(token: string, user: AdminUser): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function logoutAdmin(redirectPath = '/admin/login'): void {
  clearAdminSession();
  if (typeof window !== 'undefined') {
    window.location.replace(redirectPath);
  }
}

export async function extractApiError(res: Response, fallback = 'Ocurrió un error inesperado'): Promise<string> {
  try {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await res.json();
      if (Array.isArray(json.errors) && json.errors.length > 0) {
        return json.errors.map((e: { message?: string }) => e.message).filter(Boolean).join('. ') || json.message || fallback;
      }
      return json.message || json.error || fallback;
    }
    const text = await res.text();
    return text.slice(0, 200) || fallback;
  } catch {
    return fallback;
  }
}

export async function adminFetch(pathOrUrl: string, init: RequestInit = {}): Promise<Response> {
  const token = getAdminToken();
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${ADMIN_API_URL}${pathOrUrl}`;

  const headers = new Headers(init.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...init, headers });

  if (res.status === 401 && typeof window !== 'undefined') {
    clearAdminSession();
    window.location.replace('/admin/login?expired=1');
  }

  return res;
}

export function resolveImageUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('/uploads/')) return `${ADMIN_API_URL}${url}`;
  return url;
}

export async function openOrderInvoicePdf(
  orderId: string,
  options?: { download?: boolean; filename?: string }
): Promise<void> {
  const query = options?.download ? '?download=1' : '';
  const res = await adminFetch(`/api/orders/${orderId}/invoice/pdf${query}`);

  if (!res.ok) {
    const msg = await extractApiError(res, 'No se pudo generar el comprobante PDF');
    throw new Error(msg);
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);

  if (options?.download) {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = options.filename || `Comprobante_${orderId.slice(0, 8).toUpperCase()}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  } else {
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
  }
}
