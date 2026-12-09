import { cacheWhat, prospectCategories, type ProspectCategory } from "@/features/prospect/config";

/**
 * Demonstração da prospecção (/demo). O banco devolve uma busca real do cache já sem nada que
 * identifique as empresas: centro, raio, nicho e, por empresa, posição arredondada e chance.
 */
export type DemoChance = "alta" | "media" | "baixa";
export type DemoPoint = [lon: number, lat: number, chance: DemoChance];

export interface DemoSnapshot {
  what: string;
  center: [number, number];
  radius: number;
  searched_at: string | null;
  total: number;
  no_site: number;
  whatsapp: number;
  points: DemoPoint[];
  pinned: boolean;
  /** true = exemplo ilustrativo (o cache ainda não tem busca boa para mostrar). */
  sample?: boolean;
}

/** Nichos que podem aparecer (os mesmos da prospecção; buscas de texto livre ficam de fora). */
export const DEMO_ALLOWED = prospectCategories.map((c) => cacheWhat(c));

export const categoryOf = (what: string): ProspectCategory | null => prospectCategories.find((c) => cacheWhat(c) === what) ?? null;

export const CHANCE_COLOR: Record<DemoChance, string> = { alta: "#2dff85", media: "#ffc94d", baixa: "#7d8781" };
export const CHANCE_TEXT: Record<DemoChance, string> = { alta: "Boa chance", media: "Chance média", baixa: "Chance baixa" };

const isPoint = (p: unknown): p is DemoPoint =>
  Array.isArray(p) && p.length === 3 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && (p[2] === "alta" || p[2] === "media" || p[2] === "baixa");

/** Confere o formato do que veio do banco (nada de confiar cegamente). */
export function parseSnapshot(data: unknown): DemoSnapshot | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const center = d.center;
  if (typeof d.what !== "string" || !categoryOf(d.what)) return null;
  if (!Array.isArray(center) || center.length !== 2 || !center.every((n) => Number.isFinite(n))) return null;
  if (!Number.isFinite(d.radius) || !Array.isArray(d.points)) return null;
  const points = d.points.filter(isPoint).slice(0, 300);
  return {
    what: d.what,
    center: [Number(center[0]), Number(center[1])],
    radius: Number(d.radius),
    searched_at: typeof d.searched_at === "string" ? d.searched_at : null,
    total: points.length,
    no_site: Number.isFinite(d.no_site) ? Number(d.no_site) : 0,
    whatsapp: Number.isFinite(d.whatsapp) ? Number(d.whatsapp) : 0,
    points,
    pinned: d.pinned === true,
  };
}

/**
 * Reserva enquanto o cache não tem uma busca boa: pontos inventados (sempre os mesmos) em volta
 * de Pinheiros, São Paulo. A página avisa que é um exemplo ilustrativo.
 */
export function sampleSnapshot(): DemoSnapshot {
  const center: [number, number] = [-46.6919, -23.5664];
  const radius = 2000;
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const points: DemoPoint[] = [];
  let noSite = 0;
  let wa = 0;
  for (let i = 0; i < 46; i++) {
    const r = Math.sqrt(rand()) * radius * 0.95;
    const a = rand() * Math.PI * 2;
    const lat = center[1] + (r * Math.sin(a)) / 111_320;
    const lon = center[0] + (r * Math.cos(a)) / (111_320 * Math.cos((center[1] * Math.PI) / 180));
    const site = rand() < 0.3;
    const whats = rand() < 0.7;
    if (!site) noSite++;
    if (whats) wa++;
    const score = (site ? 0 : 45) + (whats ? 30 : 15) + (r <= 1000 ? 25 : r <= radius / 3 ? 15 : r <= (radius * 2) / 3 ? 8 : 3);
    points.push([Math.round(lon * 1000) / 1000, Math.round(lat * 1000) / 1000, score >= 70 ? "alta" : score >= 40 ? "media" : "baixa"]);
  }
  return { what: cacheWhat(prospectCategories.find((c) => c.id === "pizzarias")!), center, radius, searched_at: null, total: points.length, no_site: noSite, whatsapp: wa, points, pinned: false, sample: true };
}

export const km = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`);
