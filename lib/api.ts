/**
 * Helpers de fetch para Server Components de la tienda pública.
 * Todos devuelven un arreglo vacío ante cualquier error para que las páginas
 * nunca se rompan si el backend está caído.
 */
import type { Producto, Categoria, Marca, Banner, ApiResponse } from '@/types/store';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

async function getList<T>(path: string, revalidate = 60): Promise<T[]> {
  try {
    const res = await fetch(`${API_BASE}${path}`, { next: { revalidate } });
    if (!res.ok) return [];
    const json: ApiResponse<T[]> = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchProductos(): Promise<Producto[]> {
  const data = await getList<Producto>('/api/products');
  return data.filter((p) => p.estado);
}

export async function fetchCategorias(): Promise<Categoria[]> {
  const data = await getList<Categoria>('/api/categories');
  return data.filter((c) => c.estado !== false);
}

export async function fetchMarcas(): Promise<Marca[]> {
  const data = await getList<Marca>('/api/brands');
  return data.filter((m) => m.estado !== false);
}

export async function fetchBanners(): Promise<Banner[]> {
  return getList<Banner>('/api/banners', 30);
}

/** Precio efectivo de un producto (oferta si aplica). */
export function getPrecioFinal(p: Producto): number {
  const base = parseFloat(p.precio || '0');
  const oferta = p.precioOferta ? parseFloat(p.precioOferta) : null;
  return p.enOferta && oferta ? oferta : base;
}

export function formatPrice(value: number): string {
  return value.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
