'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ShoppingBag, Check, MessageCircle, PackageX } from 'lucide-react';
import { siteConfig, buildWhatsAppUrl } from '@/lib/constants';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/api';
import WishlistButton from '@/components/WishlistButton';
import type { Producto } from '@/types/store';

interface ProductCardProps {
  producto: Producto;
}

const LOW_STOCK_THRESHOLD = 5;

export default function ProductCard({ producto }: ProductCardProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Parseamos los precios (Prisma serializa Decimal como string)
  const precioBase = parseFloat(producto.precio || '0');
  const precioOferta = producto.precioOferta ? parseFloat(producto.precioOferta) : null;
  const { mostrarPrecio, enOferta, stock } = producto;

  const enOfertaActiva = enOferta && precioOferta !== null && precioOferta > 0;
  const precioFinal = enOfertaActiva ? (precioOferta as number) : precioBase;
  const descuento =
    enOfertaActiva && precioBase > 0 ? Math.round((1 - (precioOferta as number) / precioBase) * 100) : 0;

  const agotado = stock <= 0;
  const ultimas = !agotado && stock <= LOW_STOCK_THRESHOLD;

  const handleAddToCart = () => {
    if (agotado) return;
    addItem({
      id: producto.id,
      nombre: producto.nombre,
      precio: precioFinal,
      imagen_url: producto.imagen_url,
    });
    setAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAdded(false), 1400);
  };

  const quoteUrl = buildWhatsAppUrl(
    `Hola ${siteConfig.name}, deseo cotizar el producto: ${producto.nombre} (SKU: ${producto.sku})`
  );

  return (
    <article className="bento-card bento-card-hover group relative flex h-full flex-col overflow-hidden">
      <Link href={`/producto/${producto.id}`} className="absolute inset-0 z-0" aria-label={`Ver ${producto.nombre}`} />

      {/* Imagen */}
      <div className="pointer-events-none relative z-10 m-2 flex aspect-square items-center justify-center overflow-hidden rounded-[1.1rem] bg-gradient-to-b from-slate-50 to-slate-100/60 p-5">
        <div className="pointer-events-auto">
          <WishlistButton productId={producto.id} />
        </div>

        {producto.imagen_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={producto.imagen_url}
            alt={producto.nombre}
            loading="lazy"
            className={`h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105 ${
              agotado ? 'opacity-50 grayscale' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-300">
            <ShoppingBag size={44} strokeWidth={1.2} />
            <span className="text-xs font-medium">Sin imagen</span>
          </div>
        )}

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {enOfertaActiva && (
            <span className="rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white shadow-md shadow-red-600/30">
              {descuento > 0 ? `-${descuento}%` : 'Oferta'}
            </span>
          )}
          {ultimas && (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800">
              Últimas unidades
            </span>
          )}
          {agotado && (
            <span className="rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white">Agotado</span>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="pointer-events-none relative z-10 flex flex-grow flex-col gap-3 px-5 pb-5 pt-2">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
            {producto.brand && <span className="text-blue-600">{producto.brand.nombre}</span>}
            {producto.brand && producto.category && <span className="text-slate-300">•</span>}
            {producto.category && <span className="truncate text-slate-400">{producto.category.nombre}</span>}
          </div>
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-blue-700">
            {producto.nombre}
          </h3>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-slate-400">SKU: {producto.sku}</p>
        </div>

        <div className="pointer-events-auto mt-auto flex items-end justify-between gap-3 pt-1">
          {mostrarPrecio ? (
            <div className="flex min-w-0 flex-col">
              {enOfertaActiva && (
                <span className="text-xs font-semibold text-slate-400 line-through">S/ {formatPrice(precioBase)}</span>
              )}
              <div className="flex items-baseline gap-1">
                <span className={`text-xs font-bold ${enOfertaActiva ? 'text-red-600' : 'text-slate-400'}`}>S/</span>
                <span
                  className={`text-2xl font-black tracking-tight ${enOfertaActiva ? 'text-red-600' : 'text-slate-950'}`}
                >
                  {formatPrice(precioFinal)}
                </span>
              </div>
            </div>
          ) : (
            <span className="text-xs font-semibold text-slate-400">Precio bajo cotización</span>
          )}

          {mostrarPrecio ? (
            <button
              onClick={handleAddToCart}
              disabled={agotado}
              aria-label={agotado ? 'Producto agotado' : `Añadir ${producto.nombre} al carrito`}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all ${
                agotado
                  ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                  : added
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                    : 'bg-blue-600 text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 active:scale-95'
              }`}
            >
              {agotado ? (
                <>
                  <PackageX size={15} /> Agotado
                </>
              ) : added ? (
                <>
                  <Check size={15} /> Añadido
                </>
              ) : (
                <>
                  <ShoppingBag size={15} /> Añadir
                </>
              )}
            </button>
          ) : (
            <a
              href={quoteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/25 transition hover:bg-emerald-600 active:scale-95"
            >
              <MessageCircle size={15} /> Cotizar
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
