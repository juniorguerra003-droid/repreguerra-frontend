'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { ArrowUpRight } from 'lucide-react';

interface LocationMapPickerProps {
  lat: number | null;
  lng: number | null;
  defaultQuery?: string;
  onChange: (lat: number | null, lng: number | null) => void;
}

// Centro inicial por defecto: Cercado de Lima (Jr. Pachitea / Centro)
const DEFAULT_CENTER: [number, number] = [-12.0547, -77.0362];

export default function LocationMapPicker({
  lat,
  lng,
  defaultQuery = '',
  onChange,
}: LocationMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [searchQuery, setSearchQuery] = useState(defaultQuery);
  const [searching, setSearching] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [helperMsg, setHelperMsg] = useState<string | null>(null);

  // Inicializar mapa Leaflet solo en cliente
  useEffect(() => {
    let mounted = true;

    async function initMap() {
      if (!containerRef.current || mapInstanceRef.current) return;
      const L = (await import('leaflet')).default;
      if (!mounted || !containerRef.current) return;

      leafletRef.current = L;

      const initialCenter: [number, number] =
        lat !== null && lng !== null ? [lat, lng] : DEFAULT_CENTER;
      const initialZoom = lat !== null && lng !== null ? 16 : 13;

      const map = L.map(containerRef.current, {
        center: initialCenter,
        zoom: initialZoom,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      const createPinIcon = () =>
        L.divIcon({
          className: '',
          iconSize: [32, 42],
          iconAnchor: [16, 41],
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 4px 8px rgba(11,30,89,0.35));">
              <div style="width:28px;height:28px;border-radius:9999px;background:#0B1E59;border:3px solid #ffffff;display:flex;align-items:center;justify-content:center;">
                <div style="width:8px;height:8px;border-radius:9999px;background:#60a5fa;"></div>
              </div>
              <div style="width:3px;height:11px;background:#0B1E59;margin-top:-2px;border-radius:2px;"></div>
            </div>
          `,
        });

      const placeOrMoveMarker = (nextLat: number, nextLng: number) => {
        const roundedLat = Number(nextLat.toFixed(6));
        const roundedLng = Number(nextLng.toFixed(6));

        if (markerRef.current) {
          markerRef.current.setLatLng([roundedLat, roundedLng]);
        } else {
          const marker = L.marker([roundedLat, roundedLng], {
            draggable: true,
            icon: createPinIcon(),
          }).addTo(map);

          marker.on('dragend', () => {
            const pos = marker.getLatLng();
            onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
          });

          markerRef.current = marker;
        }

        onChangeRef.current(roundedLat, roundedLng);
      };

      if (lat !== null && lng !== null) {
        const marker = L.marker([lat, lng], {
          draggable: true,
          icon: createPinIcon(),
        }).addTo(map);

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
        });

        markerRef.current = marker;
      }

      map.on('click', (e: any) => {
        placeOrMoveMarker(e.latlng.lat, e.latlng.lng);
        setHelperMsg(null);
      });

      mapInstanceRef.current = map;
      setTimeout(() => map.invalidateSize(), 120);
    }

    initMap();

    return () => {
      mounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar cuando se borra o actualiza externamente el marcador
  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    if (lat === null || lng === null) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      const icon = L.divIcon({
        className: '',
        iconSize: [32, 42],
        iconAnchor: [16, 41],
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 4px 8px rgba(11,30,89,0.35));">
            <div style="width:28px;height:28px;border-radius:9999px;background:#0B1E59;border:3px solid #ffffff;display:flex;align-items:center;justify-content:center;">
              <div style="width:8px;height:8px;border-radius:9999px;background:#60a5fa;"></div>
            </div>
            <div style="width:3px;height:11px;background:#0B1E59;margin-top:-2px;border-radius:2px;"></div>
          </div>
        `,
      });
      const marker = L.marker([lat, lng], { draggable: true, icon }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });
      markerRef.current = marker;
    }
  }, [lat, lng]);

  const buscarDireccionEnMapa = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setHelperMsg(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=pe&limit=1&q=${encodeURIComponent(
        q
      )}`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'es' },
      });
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        const foundLat = Number(parseFloat(results[0].lat).toFixed(6));
        const foundLng = Number(parseFloat(results[0].lon).toFixed(6));
        onChange(foundLat, foundLng);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([foundLat, foundLng], 17);
        }
      } else {
        setHelperMsg('No encontramos esa calle exacta. Puedes hacer clic directamente sobre el mapa.');
      }
    } catch {
      setHelperMsg('Haz clic directamente sobre el mapa para colocar el marcador.');
    } finally {
      setSearching(false);
    }
  };

  const usarUbicacionActual = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setHelperMsg('Tu navegador no soporta geolocalización automática.');
      return;
    }
    setLocatingGps(true);
    setHelperMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        onChange(nextLat, nextLng);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([nextLat, nextLng], 17);
        }
        setLocatingGps(false);
      },
      () => {
        setHelperMsg('No se pudo obtener el GPS. Haz clic manualmente en el mapa.');
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const googleMapsUrl =
    lat !== null && lng !== null
      ? `https://www.google.com/maps?q=${lat},${lng}`
      : null;

  return (
    <div className="space-y-3">
      {/* Buscador de calle + botón GPS */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                buscarDireccionEnMapa();
              }
            }}
            placeholder="Buscar calle o distrito en el mapa (ej. Av. Argentina 1450, Lima)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={buscarDireccionEnMapa}
            disabled={searching}
            className="shrink-0 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 text-xs font-bold text-slate-800 transition cursor-pointer"
          >
            {searching ? 'Buscando...' : 'Ubicar'}
          </button>
        </div>

        <button
          type="button"
          onClick={usarUbicacionActual}
          disabled={locatingGps}
          className="shrink-0 rounded-xl border border-blue-200 bg-blue-50/80 hover:bg-blue-100/80 px-3.5 py-2 text-xs font-bold text-blue-800 transition cursor-pointer"
        >
          {locatingGps ? 'Detectando...' : 'Usar mi GPS'}
        </button>
      </div>

      {helperMsg && <p className="text-xs text-amber-700 font-medium">{helperMsg}</p>}

      {/* Contenedor del mapa */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 shadow-inner">
        <div ref={containerRef} className="h-64 w-full z-0" />
      </div>

      {/* Pie del mapa: estado de coordenadas (opcional) + enlace Google Maps */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {lat !== null && lng !== null ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-700">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Pin fijado: {lat.toFixed(5)}, {lng.toFixed(5)}
            </span>
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-blue-700 hover:text-blue-900"
              >
                Abrir en Google Maps <ArrowUpRight size={13} />
              </a>
            )}
          </div>
        ) : (
          <span className="text-slate-500">
            Haz clic sobre el mapa para colocar un marcador de referencia (opcional).
          </span>
        )}

        {lat !== null && lng !== null && (
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className="text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            Quitar marcador
          </button>
        )}
      </div>
    </div>
  );
}
