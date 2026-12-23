'use client';

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Download,
} from 'lucide-react';
import { adminFetch, extractApiError } from '@/lib/adminAuth';

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ParsedRow {
  nombre: string;
  sku: string;
  descripcion: string;
  precio: number;
  stock: number;
  categoryId: string;
  brandId?: string | null;
  imagen_url: string;
}

export default function BulkUploadModal({
  isOpen,
  onClose,
  onSuccess,
}: BulkUploadModalProps) {
  const [archivoNombre, setArchivoNombre] = useState('');
  const [productosPreview, setProductosPreview] = useState<ParsedRow[]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const descargarPlantilla = () => {
    const templateData = [
      {
        nombre: 'Cámara Bullet IP 4MP Hikvision',
        sku: 'CAM-BUL-001',
        descripcion: 'Resolución 4MP, visión nocturna IR 30m, IP67',
        precio: 249.9,
        stock: 15,
        categoryId: 'PEGAR-UUID-DE-CATEGORIA-AQUI',
        brandId: '',
        imagen_url: 'https://ejemplo.com/imagen.jpg',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'PlantillaProductos');
    XLSX.writeFile(workbook, 'Plantilla_Carga_Productos.xlsx');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setArchivoNombre(file.name);
    setErrorMsg('');

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

        if (jsonData.length === 0) {
          setErrorMsg('El archivo Excel está vacío.');
          setProductosPreview([]);
          return;
        }

        const mappedData: ParsedRow[] = jsonData.map((row) => ({
          nombre: String(row.nombre || row.Nombre || '').trim(),
          sku: String(row.sku || row.SKU || '').trim(),
          descripcion: String(row.descripcion || row.Descripcion || '').trim(),
          precio: Number(row.precio || row.Precio || 0),
          stock: parseInt(String(row.stock || row.Stock || 0), 10),
          categoryId: String(row.categoryId || row.CategoryId || '').trim(),
          brandId: String(row.brandId || row.BrandId || '').trim() || null,
          imagen_url: String(row.imagen_url || row.Imagen_url || '').trim(),
        }));

        setProductosPreview(mappedData);
      } catch {
        setErrorMsg('Error al leer el archivo. Asegúrate de usar un .xlsx o .csv válido.');
        setProductosPreview([]);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const subirProductosMasivos = async () => {
    if (productosPreview.length === 0) return;

    const invalidos = productosPreview.filter(
      (p) => !p.nombre || !p.sku || !p.categoryId || p.precio <= 0 || Number.isNaN(p.precio)
    );
    if (invalidos.length > 0) {
      setErrorMsg(
        `Hay ${invalidos.length} filas incompletas. Verifica nombre, sku, categoryId y precio mayor a 0.`
      );
      return;
    }

    setSubiendo(true);
    setErrorMsg('');

    try {
      const res = await adminFetch('/api/products/bulk', {
        method: 'POST',
        body: JSON.stringify(productosPreview),
      });

      if (res.ok) {
        setProductosPreview([]);
        setArchivoNombre('');
        onSuccess();
        onClose();
      } else if (res.status !== 401) {
        setErrorMsg(await extractApiError(res, 'Error al procesar los productos'));
      }
    } catch {
      setErrorMsg('Error de conexión al enviar los datos.');
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-emerald-600" />
            Carga Masiva por Excel / CSV
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5">
          <div className="bg-blue-50/70 border border-blue-100 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-blue-900">1. Descarga el formato oficial</p>
              <p className="text-xs text-blue-700 mt-0.5">
                Los SKUs duplicados se omiten automáticamente.
              </p>
            </div>
            <button
              type="button"
              onClick={descargarPlantilla}
              className="inline-flex items-center gap-1.5 bg-white border border-blue-200 text-blue-700 px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-blue-50 cursor-pointer shrink-0"
            >
              <Download size={14} /> Plantilla .xlsx
            </button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/30 p-8 rounded-2xl text-center cursor-pointer transition-all"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".xlsx,.xls,.csv"
              className="hidden"
            />
            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-blue-600 flex items-center justify-center mx-auto mb-3 shadow-sm">
              <UploadCloud size={22} />
            </div>
            {archivoNombre ? (
              <p className="font-bold text-slate-900 text-sm">{archivoNombre}</p>
            ) : (
              <p className="font-bold text-slate-700 text-sm">
                Haz clic para seleccionar tu archivo Excel (.xlsx o .csv)
              </p>
            )}
          </div>

          {errorMsg && (
            <div className="bg-rose-50 text-rose-700 border border-rose-200 p-3.5 rounded-xl flex items-start gap-2.5 text-xs font-medium">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {productosPreview.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} /> {productosPreview.length} filas detectadas
                </span>
              </div>
              <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                {productosPreview.slice(0, 8).map((p, idx) => (
                  <div key={idx} className="p-2.5 flex justify-between items-center gap-4">
                    <span className="font-semibold text-slate-900 truncate">{p.nombre}</span>
                    <span className="font-mono text-slate-500 shrink-0">
                      {p.sku} · S/ {p.precio.toFixed(2)}
                    </span>
                  </div>
                ))}
                {productosPreview.length > 8 && (
                  <div className="p-2 text-center text-slate-500 bg-slate-50">
                    +{productosPreview.length - 8} filas más
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200/70 rounded-xl"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={subirProductosMasivos}
            disabled={productosPreview.length === 0 || subiendo}
            className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-xl cursor-pointer"
          >
            {subiendo ? 'Importando...' : `Importar (${productosPreview.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
