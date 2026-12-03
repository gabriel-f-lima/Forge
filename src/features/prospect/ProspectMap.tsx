"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { LonLat } from "@/integrations/tomtom";
import type { Chance } from "./score";

interface ProspectMapProps {
  /** Chave pública da TomTom, restrita ao domínio no painel deles. */
  mapKey: string;
  /** Centros das áreas escolhidas (até 3); a última é a que o próximo toque troca. */
  centers: LonLat[];
  radius: number;
  /** Pontos exibidos (já filtrados), numerados na ordem da lista. */
  leads: MapLead[];
  /** Resultado da busca: o mapa se ajusta a ele (e não a cada filtro). */
  fitTo: { position: LonLat }[] | null;
  /** Muda quando a pessoa vai para outra cidade. */
  focus: { center: LonLat; zoom: number } | null;
  onPick: (center: LonLat) => void;
  selectedId: string | null;
  /** Empresa sob o mouse na lista: o pino dela cresce. */
  hoverId?: string | null;
  onSelect: (id: string) => void;
  /** Busca em andamento: o círculo pulsa. */
  searching?: boolean;
  /** Dica sobre o mapa (ex.: "Toque no mapa para escolher a área"). */
  hint?: string | null;
}

type MapLead = { id: string; name: string; position: LonLat; n: number; chance: Chance };

const BRAZIL: L.LatLngExpression = [-15.8, -47.9];
const ATTRIBUTION = "©TomTom, ©OpenStreetMap";
const SIGNAL = "#2dff85";

/** Pino numerado na cor da chance; só número no HTML (o nome, de fonte externa, vai como texto puro na dica). */
const pin = (lead: MapLead) =>
  L.divIcon({ className: `prospect-pin is-${lead.chance}`, html: `<span>${lead.n}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] });

/** Mapa escuro da TomTom: toque para escolher o centro da busca. */
export default function ProspectMap(props: ProspectMapProps) {
  const { mapKey, centers, radius, leads, fitTo, focus, onPick, selectedId, hoverId = null, onSelect, searching = false, hint = null } = props;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const area = useRef<L.LayerGroup | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const byId = useRef(new Map<string, L.Marker>());
  const pick = useRef(onPick);
  const select = useRef(onSelect);
  const chosen = useRef(selectedId);
  const hovered = useRef(hoverId);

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
      L.circle(latLng, { radius, color: SIGNAL, weight: last ? 1.5 : 1, dashArray: last ? undefined : "4 6", fillColor: SIGNAL, fillOpacity: last ? 0.07 : 0.035, className: "prospect-area" }).addTo(area.current!);
      const dot = L.circleMarker(latLng, { radius: 6, color: "#030403", weight: 2.5, fillColor: SIGNAL, fillOpacity: 1 });
      if (list.length > 1) {
        const tag = document.createElement("span");
        tag.textContent = `Área ${i + 1}`;
        dot.bindTooltip(tag, { permanent: true, direction: "top", offset: [0, -8], className: "prospect-tag" });
      }
      dot.addTo(area.current!);
    });
  }, [centersKey, radius]);

  // aproxima dos resultados para os pontos não ficarem empilhados
  useEffect(() => {
    if (!fitTo || fitTo.length < 2) return;
    map.current?.flyToBounds(L.latLngBounds(fitTo.map((l) => [l.position[1], l.position[0]] as L.LatLngTuple)), {
      padding: [40, 40],
      maxZoom: 16,
      duration: 0.8,
    });
  }, [fitTo]);

  const mark = (id: string | null, cls: string, on: boolean) => {
    const marker = byId.current.get(id ?? "");
    marker?.getElement()?.classList.toggle(cls, on);
    marker?.setZIndexOffset(on ? 1000 : 0);
  };

  useEffect(() => {
    markers.current?.clearLayers();
    byId.current.clear();
    // os primeiros da lista por cima dos outros
    [...leads].reverse().forEach((lead) => {
      // texto puro (nunca HTML): nomes vêm de fonte externa
      const label = document.createElement("span");
      label.textContent = `${lead.n}. ${lead.name}`;
      const marker = L.marker([lead.position[1], lead.position[0]], { icon: pin(lead), keyboard: false, riseOnHover: true })
        .bindTooltip(label, { direction: "top", offset: [0, -14] })
        .on("click", () => select.current(lead.id))
        .addTo(markers.current!);
      byId.current.set(lead.id, marker);
    });
    mark(chosen.current, "is-on", true);
    mark(hovered.current, "is-hover", true);
  }, [leads]);

  useEffect(() => {
    mark(chosen.current, "is-on", false);
    chosen.current = selectedId;
    mark(selectedId, "is-on", true);
    // empresa escolhida na lista fora da vista: o mapa vai até ela
    const marker = byId.current.get(selectedId ?? "");
    if (marker && map.current && !map.current.getBounds().pad(-0.1).contains(marker.getLatLng())) map.current.panTo(marker.getLatLng());
  }, [selectedId]);

  useEffect(() => {
    mark(hovered.current, "is-hover", false);
    hovered.current = hoverId;
    mark(hoverId, "is-hover", true);
  }, [hoverId]);

  const pill = searching ? "Buscando empresas…" : hint;
  return (
    // isolate: as camadas do Leaflet (z-index até 1000) não passam por cima do cabeçalho fixo
    <div className="relative isolate" data-searching={searching || undefined}>
      <div ref={el} role="application" aria-label="Mapa: toque para escolher o centro da busca" className="prospect-map w-full" />
      {pill && (
        <p
          role="status"
          className="pointer-events-none absolute top-3 left-1/2 z-[500] inline-flex max-w-[calc(100%-6rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-signal/40 bg-void/85 px-3.5 py-1.5 text-[0.8125rem] font-medium whitespace-nowrap text-signal shadow-[0_10px_30px_-12px_rgb(0_0_0/0.9)] backdrop-blur"
        >
          <span aria-hidden="true" className={searching ? "size-2 animate-pulse rounded-full bg-signal" : "size-2 rounded-full bg-signal"} />
          <span className="truncate">{pill}</span>
        </p>
      )}
    </div>
  );
}
