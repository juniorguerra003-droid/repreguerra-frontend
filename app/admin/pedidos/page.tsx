'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Eye,
  X,
  CreditCard,
  MapPin,
  PackageCheck,
  User as UserIcon,
  Calendar,
  FileImage,
  Search,
  RefreshCw,
  FileText,
  Download,
  MessageSquare,
  Mail,
  CheckCircle2,
  ArrowRight,
  Receipt,
} from 'lucide-react';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import {
  adminFetch,
  extractApiError,
  openOrderInvoicePdf,
  resolveImageUrl,
} from '@/lib/adminAuth';

interface OrderItem {
  id: string;
  cantidad: number;
  precio_unitario: string | number;
  product?: { nombre: string; imagen_url?: string | null; sku?: string };
}

interface InvoiceData {
  id: string;
  tipo: 'BOLETA' | 'FACTURA';
  serie: string;
  correlativo: number;
  numeroCompleto: string;
  clienteNombre: string;
  clienteTipoDoc: string;
  clienteNumDoc: string;
  clienteDireccion?: string | null;
  subtotal: string | number;
  igv: string | number;
  total: string | number;
  emitidoAt: string;
}

interface Pedido {
  id: string;
  total: string | number;
  estado_pedido: string;
  direccion_envio: string;
  createdAt: string;
  user?: {
    nombre_completo?: string;
    email?: string;
    telefono?: string | null;
    tipo_documento?: 'DNI' | 'RUC';
    num_documento?: string;
  };
  payment?: {
    metodo_pago?: string;
    estado_pago?: string;
    comprobante_url?: string | null;
  };
  invoice?: InvoiceData | null;
  orderItems: OrderItem[];
}

const ORDER_STATUSES = ['PENDIENTE', 'PROCESANDO', 'ENVIADO', 'COMPLETADO', 'CANCELADO'] as const;

const STATUS_BADGE: Record<string, string> = {
  PENDIENTE: 'bg-amber-50 text-amber-700 border-amber-200',
  PROCESANDO: 'bg-blue-50 text-blue-700 border-blue-200',
  ENVIADO: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  COMPLETADO: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELADO: 'bg-rose-50 text-rose-700 border-rose-200',
};

function buildQuickOrderWhatsApp(pedido: Pedido, invoice?: InvoiceData | null): string | null {
  const rawPhone = pedido.user?.telefono;
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.length === 9 && digits.startsWith('9') ? `51${digits}` : digits;

  const shortId = pedido.id.slice(0, 8).toUpperCase();
  const compText = invoice ? `\nComprobante: *${invoice.numeroCompleto}* (${invoice.tipo})` : '';
  const msg =
    `Hola ${pedido.user?.nombre_completo || 'Cliente'}, te saludamos de *Representaciones Guerra S.A.C.*\n\n` +
    `Tu pedido *#${shortId}* se encuentra en estado: *${pedido.estado_pedido}*.` +
    compText +
    `\nTotal: *S/ ${Number(pedido.total).toFixed(2)}*\nDirección: ${pedido.direccion_envio}`;

  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
}

function OrderDetailModal({
  pedido,
  onClose,
  onInvoiceUpdated,
  showToast,
}: {
  pedido: Pedido;
  onClose: () => void;
  onInvoiceUpdated: (orderId: string, invoice: InvoiceData) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [invoice, setInvoice] = useState<InvoiceData | null>(pedido.invoice || null);
  const [tipoComp, setTipoComp] = useState<'BOLETA' | 'FACTURA'>(
    pedido.invoice?.tipo || (pedido.user?.tipo_documento === 'RUC' ? 'FACTURA' : 'BOLETA')
  );
  const [docNum, setDocNum] = useState(
    pedido.invoice?.clienteNumDoc || pedido.user?.num_documento || ''
  );
  const [razonSocial, setRazonSocial] = useState(
    pedido.invoice?.clienteNombre || pedido.user?.nombre_completo || ''
  );
  const [editingBilling, setEditingBilling] = useState(false);
  const [emitiendo, setEmitiendo] = useState(false);
  const [abriendoPdf, setAbriendoPdf] = useState(false);
  const [notificando, setNotificando] = useState(false);
  const [emailStatusBadge, setEmailStatusBadge] = useState<string | null>(null);

  const totalNum = Number(pedido.total);
  const subtotalNum = invoice
    ? Number(invoice.subtotal)
    : Number((totalNum / 1.18).toFixed(2));
  const igvNum = invoice ? Number(invoice.igv) : Number((totalNum - subtotalNum).toFixed(2));

  const emitirComprobante = async () => {
    if (tipoComp === 'FACTURA' && docNum.trim().length !== 11) {
      showToast('Para emitir FACTURA ingresa un RUC válido de 11 dígitos.', 'error');
      return;
    }

    setEmitiendo(true);
    try {
      const res = await adminFetch(`/api/orders/admin/${pedido.id}/invoice`, {
        method: 'POST',
        body: JSON.stringify({
          tipo: tipoComp,
          clienteTipoDoc: tipoComp === 'FACTURA' ? 'RUC' : 'DNI',
          clienteNumDoc: docNum.trim() || '00000000',
          clienteNombre: razonSocial.trim() || 'CLIENTE VARIOS',
          clienteDireccion: pedido.direccion_envio,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setInvoice(data.data);
        onInvoiceUpdated(pedido.id, data.data);
        setEditingBilling(false);
        showToast(`Comprobante ${data.data.numeroCompleto} emitido.`, 'success');
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'Error al emitir comprobante'), 'error');
      }
    } catch {
      showToast('Error de red al emitir comprobante.', 'error');
    } finally {
      setEmitiendo(false);
    }
  };

  const handlePdf = async (download: boolean) => {
    setAbriendoPdf(true);
    try {
      await openOrderInvoicePdf(pedido.id, {
        download,
        filename: invoice
          ? `Comprobante_${invoice.numeroCompleto}.pdf`
          : `Comprobante_${pedido.id.slice(0, 8).toUpperCase()}.pdf`,
      });
      if (!invoice) {
        // Refrescar datos del comprobante recién emitido automáticamente
        const res = await adminFetch(`/api/orders/${pedido.id}`);
        if (res.ok) {
          const d = await res.json();
          if (d.data?.invoice) {
            setInvoice(d.data.invoice);
            onInvoiceUpdated(pedido.id, d.data.invoice);
          }
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error generando PDF', 'error');
    } finally {
      setAbriendoPdf(false);
    }
  };

  const dispararNotificaciones = async (abrirWhatsApp = false) => {
    setNotificando(true);
    try {
      const res = await adminFetch(`/api/orders/admin/${pedido.id}/notify`, {
        method: 'POST',
      });
      if (res.ok) {
        const d = await res.json();
        const result = d.data;
        if (result?.invoice) {
          setInvoice(result.invoice);
          onInvoiceUpdated(pedido.id, result.invoice);
        }
        setEmailStatusBadge(
          result?.emailSent ? 'Correo enviado (SMTP)' : 'Registrado en bitácora'
        );
        showToast('Comprobante y alertas procesadas correctamente.', 'success');

        if (abrirWhatsApp && result?.whatsappUrl) {
          window.open(result.whatsappUrl, '_blank', 'noopener,noreferrer');
        }
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'Error al enviar alertas'), 'error');
      }
    } catch {
      showToast('Error de red al procesar notificaciones.', 'error');
    } finally {
      setNotificando(false);
    }
  };

  const whatsappDirectUrl = buildQuickOrderWhatsApp(pedido, invoice);

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              Orden y Facturación Electrónica
            </p>
            <h2 className="text-lg font-extrabold text-slate-900 font-mono">
              #{pedido.id.slice(0, 8).toUpperCase()}
              {invoice && (
                <span className="ml-2.5 text-xs font-sans font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                  {invoice.tipo} {invoice.numeroCompleto}
                </span>
              )}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl transition-colors"
            aria-label="Cerrar detalle"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {/* Flujo de Automatización (Idea 2) */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-600 text-white">
                Automatización · Comprobante PDF y Alertas
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-600">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-emerald-700">
                  <CheckCircle2 size={13} /> Pedido #{pedido.id.slice(0, 6).toUpperCase()}
                </span>
                <ArrowRight size={13} className="text-slate-400" />
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border ${
                    invoice
                      ? 'bg-white border-blue-200 text-blue-700'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  <FileText size={13} /> {invoice ? invoice.numeroCompleto : 'Generar PDF'}
                </span>
                <ArrowRight size={13} className="text-slate-400" />
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                  Alertas Cliente
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Tarjeta Izquierda: Boleta / Factura Electrónica */}
              <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center font-extrabold text-xs">
                        PDF
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 uppercase">
                          {invoice?.tipo === 'FACTURA'
                            ? 'Factura Electrónica'
                            : 'Boleta de Venta Electrónica'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {invoice ? invoice.numeroCompleto : 'Emisión automática disponible'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingBilling((v) => !v)}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      {editingBilling ? 'Cerrar edición' : 'Cambiar Boleta/Factura'}
                    </button>
                  </div>

                  {editingBilling ? (
                    <div className="pt-3 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={tipoComp}
                          onChange={(e) =>
                            setTipoComp(e.target.value as 'BOLETA' | 'FACTURA')
                          }
                          className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                        >
                          <option value="BOLETA">BOLETA (B001)</option>
                          <option value="FACTURA">FACTURA (F001)</option>
                        </select>
                        <input
                          type="text"
                          value={docNum}
                          onChange={(e) => setDocNum(e.target.value)}
                          placeholder={tipoComp === 'FACTURA' ? 'RUC (11 dígitos)' : 'DNI'}
                          className="px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 bg-slate-50"
                        />
                      </div>
                      <input
                        type="text"
                        value={razonSocial}
                        onChange={(e) => setRazonSocial(e.target.value)}
                        placeholder="Cliente o Razón Social"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 bg-slate-50"
                      />
                      <button
                        type="button"
                        disabled={emitiendo}
                        onClick={emitirComprobante}
                        className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        {emitiendo ? 'Emitiendo...' : `Guardar y Emitir ${tipoComp}`}
                      </button>
                    </div>
                  ) : (
                    <div className="pt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">RUC Emisor:</span>
                        <span className="font-mono font-bold text-slate-800">20517482910</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Receptor:</span>
                        <span className="font-semibold text-slate-800 truncate max-w-[190px]">
                          {invoice?.clienteNombre || pedido.user?.nombre_completo || 'Cliente'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Subtotal (Op. Gravada):</span>
                        <span className="font-semibold text-slate-800">
                          S/ {subtotalNum.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">IGV (18%):</span>
                        <span className="font-semibold text-slate-800">
                          S/ {igvNum.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t border-slate-100 text-sm font-extrabold text-slate-900">
                        <span>Total:</span>
                        <span>S/ {totalNum.toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    disabled={abriendoPdf}
                    onClick={() => handlePdf(false)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Receipt size={14} />
                    {abriendoPdf ? 'Generando...' : 'Ver PDF + QR'}
                  </button>
                  <button
                    type="button"
                    disabled={abriendoPdf}
                    onClick={() => handlePdf(true)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Download size={14} />
                    Descargar
                  </button>
                </div>
              </div>

              {/* Columna Derecha: Notificaciones WhatsApp + Correo */}
              <div className="md:col-span-5 flex flex-col justify-between gap-3">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <MessageSquare size={15} className="text-emerald-600" />
                      WhatsApp Cliente
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Estado: {pedido.estado_pedido}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {pedido.user?.telefono
                      ? `Teléfono: ${pedido.user.telefono}`
                      : 'El cliente no registró teléfono en su perfil.'}
                  </p>
                  {whatsappDirectUrl ? (
                    <button
                      type="button"
                      disabled={notificando}
                      onClick={() => dispararNotificaciones(true)}
                      className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Enviar alerta por WhatsApp
                    </button>
                  ) : (
                    <span className="block text-center py-1.5 px-3 rounded-xl bg-slate-100 text-slate-400 text-[11px] font-bold">
                      Sin número WhatsApp
                    </span>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <Mail size={15} className="text-blue-600" />
                      Correo con PDF
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {emailStatusBadge || 'Adjunto PDF'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {pedido.user?.email || 'Sin correo electrónico'}
                  </p>
                  <button
                    type="button"
                    disabled={notificando || !pedido.user?.email}
                    onClick={() => dispararNotificaciones(false)}
                    className="w-full py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {notificando ? 'Procesando...' : 'Enviar comprobante por correo'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Info Cliente y Pago */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <UserIcon size={14} className="text-blue-600" />
                Cliente y Envío
              </h3>
              <p className="text-sm font-bold text-slate-900">
                {pedido.user?.nombre_completo || 'Cliente Invitado'}
              </p>
              <p className="text-xs text-slate-600">{pedido.user?.email || 'Sin correo'}</p>
              {pedido.user?.telefono && (
                <p className="text-xs text-slate-600">Tel: {pedido.user.telefono}</p>
              )}
              {pedido.user?.num_documento && (
                <p className="text-xs text-slate-600">
                  {pedido.user.tipo_documento}: {pedido.user.num_documento}
                </p>
              )}
              <div className="pt-2 border-t border-slate-200 flex items-start gap-2 text-xs text-slate-700">
                <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <span>{pedido.direccion_envio}</span>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <CreditCard size={14} className="text-emerald-600" />
                Pago y Voucher
              </h3>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Método:</span>
                <span className="font-bold text-slate-800">
                  {pedido.payment?.metodo_pago || 'No especificado'}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Estado pago:</span>
                <span className="font-bold text-slate-800">
                  {pedido.payment?.estado_pago || 'PENDIENTE'}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Fecha:</span>
                <span className="font-medium text-slate-700 flex items-center gap-1">
                  <Calendar size={12} />
                  {new Date(pedido.createdAt).toLocaleDateString('es-PE', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>

              {pedido.payment?.comprobante_url && (
                <a
                  href={resolveImageUrl(pedido.payment.comprobante_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                >
                  <FileImage size={14} /> Ver voucher subido por el cliente
                </a>
              )}
            </div>
          </div>

          {/* Lista de productos */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <PackageCheck size={15} className="text-blue-600" />
              Productos del pedido ({pedido.orderItems?.length || 0})
            </h3>
            <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
              {pedido.orderItems?.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 flex items-center justify-between gap-4 bg-white"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.product?.imagen_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveImageUrl(item.product.imagen_url)}
                        alt={item.product?.nombre || 'Producto'}
                        className="w-11 h-11 rounded-xl object-contain border border-slate-200 bg-slate-50 p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                        <PackageCheck size={16} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {item.product?.nombre || 'Producto eliminado'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.cantidad} x S/ {Number(item.precio_unitario).toFixed(2)}
                        {item.product?.sku ? ` · SKU: ${item.product.sku}` : ''}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 shrink-0">
                    S/ {(item.cantidad * Number(item.precio_unitario)).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminPedidosPage() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<string>('TODOS');
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState<Pedido | null>(null);
  const [actualizandoId, setActualizandoId] = useState<string | null>(null);
  const [pdfLoadingId, setPdfLoadingId] = useState<string | null>(null);
  const [recentAlert, setRecentAlert] = useState<{
    orderShortId: string;
    estado: string;
    numeroCompleto?: string;
    whatsappUrl?: string | null;
  } | null>(null);

  const { toasts, showToast, dismissToast } = useAdminToast();

  const cargarPedidos = useCallback(async () => {
    setCargando(true);
    try {
      const res = await adminFetch('/api/orders/admin/all');
      if (res.ok) {
        const data = await res.json();
        if (data.success) setPedidos(data.data || []);
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudieron cargar los pedidos'), 'error');
      }
    } catch {
      showToast('Error al conectar con el servidor de pedidos.', 'error');
    } finally {
      setCargando(false);
    }
  }, [showToast]);

  useEffect(() => {
    cargarPedidos();
  }, [cargarPedidos]);

  const actualizarInvoiceLocal = (orderId: string, invoice: InvoiceData) => {
    setPedidos((prev) =>
      prev.map((p) => (p.id === orderId ? { ...p, invoice } : p))
    );
  };

  const cambiarEstado = async (id: string, nuevoEstado: string) => {
    setActualizandoId(id);
    try {
      const res = await adminFetch(`/api/orders/admin/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ estado: nuevoEstado }),
      });

      if (res.ok) {
        const payload = await res.json();
        setPedidos((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  estado_pedido: nuevoEstado,
                  invoice: payload.invoice || p.invoice,
                }
              : p
          )
        );

        const shortId = id.slice(0, 8).toUpperCase();
        showToast(
          `Pedido #${shortId} actualizado a ${nuevoEstado}${
            payload.invoice ? ` · ${payload.invoice.numeroCompleto}` : ''
          }.`,
          'success'
        );

        if (payload.notification) {
          setRecentAlert({
            orderShortId: shortId,
            estado: nuevoEstado,
            numeroCompleto: payload.invoice?.numeroCompleto,
            whatsappUrl: payload.notification.whatsappUrl,
          });
        }
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo actualizar el estado'), 'error');
      }
    } catch {
      showToast('Error de red al cambiar el estado del pedido.', 'error');
    } finally {
      setActualizandoId(null);
    }
  };

  const abrirPdfRapido = async (pedido: Pedido) => {
    setPdfLoadingId(pedido.id);
    try {
      await openOrderInvoicePdf(pedido.id, { download: false });
      if (!pedido.invoice) {
        cargarPedidos();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo abrir el PDF', 'error');
    } finally {
      setPdfLoadingId(null);
    }
  };

  const pedidosFiltrados = pedidos.filter((p) => {
    const matchEstado = filtroEstado === 'TODOS' || p.estado_pedido === filtroEstado;
    const q = busqueda.trim().toLowerCase();
    if (!q) return matchEstado;
    const matchQuery =
      p.id.toLowerCase().includes(q) ||
      (p.invoice?.numeroCompleto || '').toLowerCase().includes(q) ||
      (p.user?.nombre_completo || '').toLowerCase().includes(q) ||
      (p.user?.email || '').toLowerCase().includes(q) ||
      (p.direccion_envio || '').toLowerCase().includes(q);
    return matchEstado && matchQuery;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Ventas, Facturación PDF y Despacho"
        title="Gestión de Pedidos"
        description="Supervisa compras, emite Boletas/Facturas electrónicas con QR y envía alertas por WhatsApp y Correo."
        actions={
          <button
            type="button"
            onClick={cargarPedidos}
            disabled={cargando}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
            Actualizar
          </button>
        }
      />

      {/* Banner de alerta automática lista al cambiar estado */}
      {recentAlert && (
        <div className="bg-emerald-950 text-emerald-50 border border-emerald-700/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={20} className="text-emerald-400 shrink-0" />
            <div className="text-xs sm:text-sm">
              <p className="font-bold">
                Pedido #{recentAlert.orderShortId} pasado a {recentAlert.estado}
                {recentAlert.numeroCompleto ? ` · Comprobante ${recentAlert.numeroCompleto} generado` : ''}
              </p>
              <p className="text-emerald-200/90 text-xs">
                Notificación de correo registrada automáticamente en bitácora.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {recentAlert.whatsappUrl && (
              <a
                href={recentAlert.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition-colors"
              >
                <MessageSquare size={14} />
                Notificar por WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => setRecentAlert(null)}
              className="p-1.5 text-emerald-300 hover:text-white"
              aria-label="Cerrar aviso"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Filtros y Búsqueda */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Buscar por # orden, B001/F001, cliente, correo o dirección..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['TODOS', ...ORDER_STATUSES] as const).map((status) => {
            const count =
              status === 'TODOS'
                ? pedidos.length
                : pedidos.filter((p) => p.estado_pedido === status).length;
            const active = filtroEstado === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFiltroEstado(status)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Orden</th>
                <th className="px-5 py-3.5">Cliente</th>
                <th className="px-5 py-3.5">Comprobante PDF</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    Cargando pedidos...
                  </td>
                </tr>
              ) : pedidosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    No se encontraron pedidos con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                pedidosFiltrados.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-mono font-bold text-slate-900">
                        #{p.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(p.createdAt).toLocaleDateString('es-PE', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {p.user?.nombre_completo || 'Cliente Invitado'}
                      </p>
                      <p className="text-xs text-slate-500">{p.user?.email || 'Sin correo'}</p>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={pdfLoadingId === p.id}
                        onClick={() => abrirPdfRapido(p)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          p.invoice
                            ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <FileText size={13} />
                        {pdfLoadingId === p.id
                          ? 'Generando...'
                          : p.invoice
                            ? p.invoice.numeroCompleto
                            : 'Emitir PDF'}
                      </button>
                      {p.payment?.comprobante_url && (
                        <span className="block text-[11px] font-semibold text-emerald-600 mt-1">
                          Voucher: {p.payment?.metodo_pago}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 font-extrabold text-slate-900 whitespace-nowrap">
                      S/ {Number(p.total).toFixed(2)}
                    </td>

                    <td className="px-5 py-4">
                      <select
                        value={p.estado_pedido}
                        disabled={actualizandoId === p.id}
                        onChange={(e) => cambiarEstado(p.id, e.target.value)}
                        className={`text-xs font-bold rounded-xl px-3 py-1.5 border outline-none cursor-pointer transition-colors ${
                          STATUS_BADGE[p.estado_pedido] ||
                          'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setPedidoSeleccionado(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Eye size={14} /> Gestionar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {pedidoSeleccionado && (
        <OrderDetailModal
          pedido={pedidoSeleccionado}
          onClose={() => setPedidoSeleccionado(null)}
          onInvoiceUpdated={actualizarInvoiceLocal}
          showToast={showToast}
        />
      )}

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
