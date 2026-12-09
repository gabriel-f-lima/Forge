"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { pinIcon, pinScale } from "@/features/prospect/pin";
import type { DemoPoint } from "./data";

interface Props {
  /** Chave pública dos mapas da TomTom (restrita ao domínio). Sem ela, só o fundo escuro. */
  mapKey: string | null;
  center: [number, number];
  radius: number;
  points: DemoPoint[];
  label: string;
}

const SIGNAL = "#2dff85";
const ATTRIBUTION = "©TomTom, ©OpenStreetMap";
/** Uma volta do radar (os pontos acendem na primeira volta, quando o radar passa por eles). */
export const SWEEP_SECONDS = 4;

/**
 * Mapa da vitrine: parado (sem arrastar, zoom ou clique), enquadrado no círculo da busca,
 * com o radar girando e um ponto por empresa, colorido pela chance.
 */
export default function DemoMap({ mapKey, center, radius, points, label }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const [radar, setRadar] = useState<{ x: number; y: number; r: number } | null>(null);

  useEffect(() => {
    const box = el.current;
    if (!box) return;
    const latLng: L.LatLngTuple = [center[1], center[0]];
    const m = L.map(box, {
      center: latLng,
      zoom: 13,
      zoomSnap: 0.25,
      attributionControl: false,
      zoomControl: false,
      dragging: false,
      touchZoom: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
    });
    if (mapKey) {
      L.tileLayer(`https://api.tomtom.com/maps/orbis/map-display/tile/{z}/{x}/{y}.png?apiVersion=1&style=street-dark&key=${encodeURIComponent(mapKey)}`, { maxZoom: 18 }).addTo(m);
    }
    L.control.attribution({ prefix: false }).addAttribution(ATTRIBUTION).addTo(m);
    const circle = L.circle(latLng, { radius, color: SIGNAL, weight: 1.5, fillColor: SIGNAL, fillOpacity: 0.05, interactive: false }).addTo(m);
    L.circleMarker(latLng, { radius: 5, color: "#030403", weight: 2, fillColor: SIGNAL, fillOpacity: 1, interactive: false }).addTo(m);

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // alfinetes: os de chance alta por cima, e os de baixo para cima no mapa (sem cortar a ponta)
    const rank = { baixa: 0, media: 1, alta: 2 } as const;
    const size = Math.max(11, pinScale(points.length).size - 3);
    const dots = [...points]
      .sort((a, b) => rank[a[2]] - rank[b[2]])
      .map(([lon, lat, chance], i) =>
        L.marker([lat, lon], {
          icon: pinIcon({ chance, size, className: calm ? undefined : "demo-dot" }),
          interactive: false,
          keyboard: false,
          zIndexOffset: rank[chance] * 1000 + i,
        }).addTo(m),
      );

    let first = true;
    const fit = () => {
      m.invalidateSize();
      m.fitBounds(circle.getBounds(), { padding: [18, 18], animate: false });
      const c = m.latLngToContainerPoint(latLng);
      const east = m.latLngToContainerPoint([center[1], circle.getBounds().getEast()]);
      setRadar({ x: c.x, y: c.y, r: Math.max(0, east.x - c.x) });
      if (first && !calm) {
        // cada ponto acende quando o radar (que sai do "meio-dia", no sentido horário) passa por ele
        dots.forEach((d) => {
          const p = m.latLngToContainerPoint(d.getLatLng());
          const deg = ((Math.atan2(p.x - c.x, c.y - p.y) * 180) / Math.PI + 360) % 360;
          const pin = d.getElement();
          if (pin) pin.style.animationDelay = `${((deg / 360) * SWEEP_SECONDS).toFixed(2)}s`;
        });
        first = false;
      }
    };
    fit();
    const ro = new ResizeObserver(() => fit());
    ro.observe(box);
    return () => {
      ro.disconnect();
      m.remove();
    };
  }, [mapKey, center, radius, points]);

  return (
    <div className="relative isolate h-full">
      <div ref={el} role="img" aria-label={label} className="demo-map size-full" />
      {radar && radar.r > 0 && (
        <div
          aria-hidden="true"
          className="demo-radar pointer-events-none absolute z-[450] rounded-full"
          style={{ left: radar.x - radar.r, top: radar.y - radar.r, width: radar.r * 2, height: radar.r * 2, ["--sweep" as string]: `${SWEEP_SECONDS}s` }}
        />
      )}
    </div>
  );
}
