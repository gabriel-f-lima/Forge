"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { LonLat } from "@/integrations/tomtom";

interface ProspectMapProps {
  /** Chave pública da TomTom, restrita ao domínio no painel deles. */
  mapKey: string;
  center: LonLat | null;
  radius: number;
  leads: { id: string; name: string; position: LonLat }[];
  /** Muda quando a pessoa vai para outra cidade. */
  focus: { center: LonLat; zoom: number } | null;
  onPick: (center: LonLat) => void;
  /** Busca em andamento: o círculo pulsa. */
  searching?: boolean;
}

const BRAZIL: L.LatLngExpression = [-15.8, -47.9];
const ATTRIBUTION = "©TomTom, ©OpenStreetMap";
const SIGNAL = "#2dff85";

/** Mapa escuro da TomTom: toque para escolher o centro da busca. */
export default function ProspectMap({ mapKey, center, radius, leads, focus, onPick, searching = false }: ProspectMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const area = useRef<L.LayerGroup | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const pick = useRef(onPick);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { center: BRAZIL, zoom: 4, minZoom: 3, maxZoom: 18, attributionControl: false });
    const key = mapKey ? `&key=${encodeURIComponent(mapKey)}` : "";
    L.tileLayer(`https://api.tomtom.com/maps/orbis/map-display/tile/{z}/{x}/{y}.png?apiVersion=1&style=street-dark${key}`, {
      maxZoom: 18,
    }).addTo(m);
    L.control.attribution({ prefix: false }).addAttribution(ATTRIBUTION).addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => pick.current([e.latlng.lng, e.latlng.lat]));
    area.current = L.layerGroup().addTo(m);
    markers.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, [mapKey]);

  useEffect(() => {
    if (focus) map.current?.flyTo([focus.center[1], focus.center[0]], focus.zoom, { duration: 0.8 });
  }, [focus]);

  useEffect(() => {
    area.current?.clearLayers();
    if (!center || !area.current) return;
    const latLng: L.LatLngExpression = [center[1], center[0]];
    L.circle(latLng, { radius, color: SIGNAL, weight: 1.5, fillColor: SIGNAL, fillOpacity: 0.06, className: "prospect-area" }).addTo(area.current);
    L.circleMarker(latLng, { radius: 5, color: "#030403", weight: 2, fillColor: SIGNAL, fillOpacity: 1 }).addTo(area.current);
  }, [center, radius]);

  useEffect(() => {
    markers.current?.clearLayers();
    // aproxima dos resultados para os pontos não ficarem empilhados
    if (leads.length > 1) {
      map.current?.flyToBounds(L.latLngBounds(leads.map((l) => [l.position[1], l.position[0]] as L.LatLngTuple)), {
        padding: [36, 36],
        maxZoom: 16,
        duration: 0.8,
      });
    }
    leads.forEach((lead) => {
      // texto puro (nunca HTML): nomes vêm de fonte externa
      const label = document.createElement("span");
      label.textContent = lead.name;
      L.circleMarker([lead.position[1], lead.position[0]], { radius: 3.5, color: "#9dffc6", weight: 1, fillColor: SIGNAL, fillOpacity: 0.9 })
        .bindTooltip(label)
        .addTo(markers.current!);
    });
  }, [leads]);

  return (
    <div className="relative" data-searching={searching || undefined}>
      <div ref={el} role="application" aria-label="Mapa: toque para escolher o centro da busca" className="prospect-map h-[360px] w-full md:h-[460px]" />
      {searching && (
        <p role="status" className="label-sys pointer-events-none absolute top-3 left-1/2 z-[500] -translate-x-1/2 border border-signal/40 bg-void/85 px-3 py-1.5 text-[0.625rem] text-signal">
          Buscando empresas…
        </p>
      )}
    </div>
  );
}
