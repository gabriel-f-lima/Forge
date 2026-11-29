import type { LonLat } from "@/integrations/tomtom";

const EARTH = 6_371_000;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Distância em metros entre dois pontos [lon, lat]. */
export function distance(a: LonLat, b: LonLat): number {
  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.sqrt(h));
}

export interface Cell {
  center: LonLat;
  radius: number;
}

/**
 * Divide um círculo em 4 células (os quadrantes do quadrado que o envolve).
 * Cada célula tem raio de ~0,71× o original para cobrir o quadrante inteiro.
 */
export function splitCell({ center, radius }: Cell): Cell[] {
  const offset = radius / 2;
  const dLat = offset / 111_320;
  const dLon = offset / (111_320 * Math.cos(rad(center[1])));
  const child = radius * 0.71;
  return [
    [center[0] - dLon, center[1] + dLat],
    [center[0] + dLon, center[1] + dLat],
    [center[0] - dLon, center[1] - dLat],
    [center[0] + dLon, center[1] - dLat],
  ].map((c) => ({ center: c as LonLat, radius: child }));
}

/** Arredonda o centro para uma grade de ~1 km: buscas próximas reaproveitam o mesmo cache. */
export const snap = ([lon, lat]: LonLat): LonLat => [Math.round(lon * 100) / 100, Math.round(lat * 100) / 100];

/** Coordenada plausível no Brasil (as buscas são sempre restritas ao país). */
export const insideBrazil = ([lon, lat]: LonLat) => lon >= -74.5 && lon <= -28 && lat >= -34.5 && lat <= 6;
