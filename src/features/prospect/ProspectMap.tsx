"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { LonLat } from "@/integrations/tomtom";
import { areaIcon, pinIcon, pinSize, type PinChance } from "./pin";

interface ProspectMapProps {
  /** Chave pública da TomTom, restrita ao domínio no painel deles. */
  mapKey: string;
  /** Áreas escolhidas (até 3); a última é a que o próximo toque troca. `label` vazio = só o número. */
  areas: { center: LonLat; label: string }[];
  /** Raio real da busca, em metros (o círculo no mapa tem exatamente esse tamanho). */
  radius: number;
  /** Arrastar o centro de uma área no mapa. */
  onMoveArea?: (index: number, center: LonLat) => void;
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
  /** Pontuação e chance de cada empresa: cor do alfinete e quem fica por cima. */
  scores?: Map<string, { score: number; chance: PinChance }>;
  /** Peças flutuantes por cima do mapa (resumo, legenda...). */
  children?: React.ReactNode;
}

type MapLead = { id: string; name: string; position: LonLat };

const BRAZIL: L.LatLngExpression = [-15.8, -47.9];
const ATTRIBUTION = "©TomTom, ©OpenStreetMap";
const SIGNAL = "#2dff85";

export default function ProspectMap(props: ProspectMapProps) {
  const { mapKey, areas, radius, onMoveArea, leads, fitTo, focus, onPick, selectedId, onSelect, searching = false, scores, children } = props;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const area = useRef<L.LayerGroup | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const byId = useRef(new Map<string, L.Marker>());
  const names = useRef(new Map<string, string>());
  const scoreOf = useRef(scores);
  const size = useRef(pinSize(0));
  const pick = useRef(onPick);
  const select = useRef(onSelect);
  const move = useRef(onMoveArea);
  const chosen = useRef(selectedId);

  useEffect(() => {
    pick.current = onPick;
    select.current = onSelect;
    move.current = onMoveArea;
    scoreOf.current = scores;
  }, [onPick, onSelect, onMoveArea, scores]);

  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { center: BRAZIL, zoom: 4, minZoom: 3, maxZoom: 18, attributionControl: false, zoomControl: false });
    L.control.zoom({ position: "topright", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(m);
    const key = mapKey ? `&key=${encodeURIComponent(mapKey)}` : "";
    // cada peça do mapa é cobrada pela TomTom: só carrega quando o mapa para (não durante o arrasto
    // nem em cada nível do zoom com os dedos)
    L.tileLayer(`https://api.tomtom.com/maps/orbis/map-display/tile/{z}/{x}/{y}.png?apiVersion=1&style=street-dark${key}`, {
      maxZoom: 18,
      updateWhenIdle: true,
      updateWhenZooming: false,
    }).addTo(m);
    L.control.attribution({ prefix: false }).addAttribution(ATTRIBUTION).addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => pick.current([e.latlng.lng, e.latlng.lat]));
    area.current = L.layerGroup().addTo(m);
    markers.current = L.layerGroup().addTo(m);
    map.current = m;
    // o mapa muda de tamanho sem a janela mudar (menu lateral recolhido, caixa da busca crescendo):
    // avisa o Leaflet para não sobrar faixa cinza
    const box = el.current;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, [mapKey]);

  useEffect(() => {
    // setView, não flyTo: o "voo" carregava o mapa em todos os níveis de zoom do caminho (~110 peças
    // pagas); assim só carrega o lugar de destino
    if (focus) map.current?.setView([focus.center[1], focus.center[0]], focus.zoom);
  }, [focus]);

  // chave estável: o efeito só redesenha quando as áreas mudam de verdade
  const areasKey = JSON.stringify(areas);
  const draggable = Boolean(onMoveArea);
  useEffect(() => {
    area.current?.clearLayers();
    if (!area.current) return;
    const list = JSON.parse(areasKey) as ProspectMapProps["areas"];
    list.forEach(({ center, label }, i) => {
      const latLng: L.LatLngExpression = [center[1], center[0]];
      const last = i === list.length - 1;
      // o círculo tem o raio real da busca (em metros), em qualquer zoom
      const circle = L.circle(latLng, {
        radius,
        color: SIGNAL,
        weight: last ? 1.6 : 1.2,
        opacity: last ? 0.9 : 0.6,
        dashArray: "6 7",
        fillColor: SIGNAL,
        fillOpacity: last ? 0.07 : 0.04,
        className: "prospect-area",
        interactive: false,
      }).addTo(area.current!);
      // bubblingMouseEvents: false — tocar no centro não marca outra área
      const pin = L.marker(latLng, {
        icon: areaIcon({ n: i + 1, label, active: last }),
        draggable,
        autoPan: true,
        keyboard: false,
        bubblingMouseEvents: false,
        // abaixo dos pontos das empresas: quem está no centro continua fácil de tocar
        zIndexOffset: -50_000,
        title: draggable ? `Arraste para mover a área ${i + 1}` : `Área ${i + 1}`,
      }).addTo(area.current!);
      pin.on("drag", () => circle.setLatLng(pin.getLatLng()));
      pin.on("dragend", () => {
        const p = pin.getLatLng();
        move.current?.(i, [p.lng, p.lat]);
      });
    });
  }, [areasKey, radius, draggable]);

  // aproxima dos resultados para os pontos não ficarem empilhados
  useEffect(() => {
    if (!fitTo || fitTo.length < 2) return;
    // fitBounds (zoom suave direto ao destino), não flyToBounds: mesmo motivo do setView acima
    map.current?.fitBounds(L.latLngBounds(fitTo.map((l) => [l.position[1], l.position[0]] as L.LatLngTuple)), {
      padding: [36, 36],
      maxZoom: 16,
    });
  }, [fitTo]);

  const icon = (sc: { score: number; chance: PinChance } | undefined, on: boolean) =>
    pinIcon({ chance: sc?.chance ?? "alta", size: size.current, selected: on });
  /** Nome da empresa: no escolhido fica sempre à mostra; nos outros, ao passar o mouse. */
  const tip = (marker: L.Marker, id: string, on: boolean) => {
    // texto puro (nunca HTML): nomes vêm de fonte externa
    const label = document.createElement("span");
    label.textContent = names.current.get(id) ?? "";
    marker.unbindTooltip().bindTooltip(label, { direction: "top", permanent: on, className: on ? "pin-name pin-name--on" : "pin-name" });
  };

  useEffect(() => {
    markers.current?.clearLayers();
    byId.current.clear();
    names.current.clear();
    size.current = pinSize(leads.length);
    // os melhores ficam por cima quando os pontos se encostam
    const order = [...leads].sort((a, b) => (scores?.get(a.id)?.score ?? 0) - (scores?.get(b.id)?.score ?? 0));
    order.forEach((lead, i) => {
      names.current.set(lead.id, lead.name);
      const on = lead.id === chosen.current;
      // bubblingMouseEvents: false — tocar no ponto escolhe a empresa, não um novo centro
      const marker = L.marker([lead.position[1], lead.position[0]], {
        icon: icon(scores?.get(lead.id), on),
        zIndexOffset: on ? 10_000 : i,
        bubblingMouseEvents: false,
        keyboard: false,
      })
        .on("click", () => select.current(lead.id))
        .addTo(markers.current!);
      tip(marker, lead.id, on);
      byId.current.set(lead.id, marker);
    });
  }, [leads, scores]);

  useEffect(() => {
    const restyle = (id: string | null, on: boolean) => {
      const marker = byId.current.get(id ?? "");
      if (!marker || !id) return;
      marker.setIcon(icon(scoreOf.current?.get(id), on));
      marker.setZIndexOffset(on ? 10_000 : 0);
      tip(marker, id, on);
    };
    restyle(chosen.current, false);
    chosen.current = selectedId;
    restyle(selectedId, true);
  }, [selectedId]);

  return (
    // isolate: as camadas do Leaflet (z-index até 1000) não passam por cima do cabeçalho fixo
    <div className="relative isolate" data-searching={searching || undefined}>
      <div ref={el} role="application" aria-label="Mapa: toque para escolher o centro da busca" className="prospect-map w-full" />
      {/* peças flutuantes: só elas recebem o toque, o resto passa para o mapa */}
      <div className="pointer-events-none absolute inset-0 z-[1000] *:pointer-events-auto">
        {searching && (
          <p role="status" className="map-hud absolute top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full px-3.5 py-1.5 text-[0.75rem] text-signal">
            <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-signal" />
            Buscando empresas…
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
