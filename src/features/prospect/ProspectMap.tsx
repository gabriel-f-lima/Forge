"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { LonLat } from "@/integrations/tomtom";

interface ProspectMapProps {
  /** Chave pública da TomTom, restrita ao domínio no painel deles. */
  mapKey: string;
  /** Centros das áreas escolhidas (até 3); a última é a que o próximo toque troca. */
  centers: LonLat[];
  radius: number;
  /** Pontos exibidos (já filtrados). */
  leads: MapLead[];
  /** Resultado da busca: o mapa se ajusta a ele (e não a cada filtro). */
  fitTo: MapLead[] | null;
  /** Muda quando a pessoa vai para outra cidade. */
  focus: { center: LonLat; zoom: number } | null;
  onPick: (center: LonLat) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Busca em andamento: o círculo pulsa. */
  searching?: boolean;
}

type MapLead = { id: string; name: string; position: LonLat };

const BRAZIL: L.LatLngExpression = [-15.8, -47.9];
const ATTRIBUTION = "©TomTom, ©OpenStreetMap";
const SIGNAL = "#2dff85";

/** Mapa escuro da TomTom: toque para escolher o centro da busca. */
const DOT = { radius: 3.5, color: "#9dffc6", weight: 1, fillColor: SIGNAL, fillOpacity: 0.9 };
const CHOSEN = { radius: 8, color: "#ffffff", weight: 2, fillColor: SIGNAL, fillOpacity: 1 };

export default function ProspectMap(props: ProspectMapProps) {
  const { mapKey, centers, radius, leads, fitTo, focus, onPick, selectedId, onSelect, searching = false } = props;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const area = useRef<L.LayerGroup | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const byId = useRef(new Map<string, L.CircleMarker>());
  const pick = useRef(onPick);
  const select = useRef(onSelect);
  const chosen = useRef(selectedId);

  useEffect(() => {
    pick.current = onPick;
    select.current = onSelect;
  }, [onPick, onSelect]);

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

  // chave estável: o efeito só redesenha quando os pontos mudam de verdade
  const centersKey = centers.map((c) => c.join(",")).join(";");
  useEffect(() => {
    area.current?.clearLayers();
    if (!area.current) return;
    const list = centersKey ? centersKey.split(";").map((c) => c.split(",").map(Number) as unknown as LonLat) : [];
    list.forEach((center, i) => {
      const latLng: L.LatLngExpression = [center[1], center[0]];
      const last = i === list.length - 1;
      L.circle(latLng, { radius, color: SIGNAL, weight: last ? 1.5 : 1, fillColor: SIGNAL, fillOpacity: last ? 0.06 : 0.035, className: "prospect-area" }).addTo(area.current!);
      const dot = L.circleMarker(latLng, { radius: 5, color: "#030403", weight: 2, fillColor: SIGNAL, fillOpacity: 1 });
      if (list.length > 1) {
        const tag = document.createElement("span");
        tag.textContent = `Área ${i + 1}`;
        dot.bindTooltip(tag, { permanent: true, direction: "top", offset: [0, -6] });
      }
      dot.addTo(area.current!);
    });
  }, [centersKey, radius]);

  // aproxima dos resultados para os pontos não ficarem empilhados
  useEffect(() => {
    if (!fitTo || fitTo.length < 2) return;
    map.current?.flyToBounds(L.latLngBounds(fitTo.map((l) => [l.position[1], l.position[0]] as L.LatLngTuple)), {
      padding: [36, 36],
      maxZoom: 16,
      duration: 0.8,
    });
  }, [fitTo]);

  useEffect(() => {
    markers.current?.clearLayers();
    byId.current.clear();
    leads.forEach((lead) => {
      // texto puro (nunca HTML): nomes vêm de fonte externa
      const label = document.createElement("span");
      label.textContent = lead.name;
      // bubblingMouseEvents: false — tocar no ponto escolhe a empresa, não um novo centro
      const marker = L.circleMarker([lead.position[1], lead.position[0]], {
        ...(lead.id === chosen.current ? CHOSEN : DOT),
        bubblingMouseEvents: false,
      })
        .bindTooltip(label)
        .on("click", () => select.current(lead.id))
        .addTo(markers.current!);
      byId.current.set(lead.id, marker);
    });
  }, [leads]);

  useEffect(() => {
    byId.current.get(chosen.current ?? "")?.setStyle(DOT).setRadius(DOT.radius);
    chosen.current = selectedId;
    const marker = byId.current.get(selectedId ?? "");
    marker?.setStyle(CHOSEN).setRadius(CHOSEN.radius).bringToFront();
  }, [selectedId]);

  return (
    // isolate: as camadas do Leaflet (z-index até 1000) não passam por cima do cabeçalho fixo
    <div className="relative isolate" data-searching={searching || undefined}>
      <div ref={el} role="application" aria-label="Mapa: toque para escolher o centro da busca" className="prospect-map h-[360px] w-full md:h-[460px]" />
      {searching && (
        <p role="status" className="label-sys pointer-events-none absolute top-3 left-1/2 z-[500] -translate-x-1/2 border border-signal/40 bg-void/85 px-3 py-1.5 text-[0.625rem] text-signal">
          Buscando empresas…
        </p>
      )}
    </div>
  );
}
