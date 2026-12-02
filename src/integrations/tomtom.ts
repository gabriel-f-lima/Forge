/**
 * TomTom (mapas Orbis) — só no servidor. A chave vem de TOMTOM_API_KEY
 * (secret do Worker) e vai no cabeçalho, nunca na URL.
 *
 * Termos da TomTom (Portal Terms, cl. 11.4 e 11.6.1): resultados não podem
 * ser guardados nem reaproveitados entre usuários. Por isso nada aqui
 * persiste ou faz cache — cada busca vai à API e o resultado vai direto à tela.
 */
const BASE = "https://api.tomtom.com/maps/orbis";
/** Só para testes locais: servidor falso em 127.0.0.1 (nunca outro host). */
const base = () => {
  const local = process.env.TOMTOM_BASE_URL?.trim();
  return local && /^http:\/\/127\.0\.0\.1:\d+\/tomtom$/.test(local) ? local : BASE;
};
const FALLBACK_ATTRIBUTION = "©TomTom, ©OpenStreetMap";

export type LonLat = [number, number];

export interface Lead {
  id: string;
  name: string;
  category: string | null;
  address: string;
  position: LonLat;
  phones: string[];
  websites: string[];
}

const apiKey = () => process.env.TOMTOM_API_KEY?.trim() || null;
export const tomtomConfigured = () => Boolean(apiKey());

async function request(path: string, init: RequestInit & { version: string; attributes?: string }) {
  const key = apiKey();
  if (!key) throw new Error("tomtom_not_configured");
  const headers: Record<string, string> = {
    "TomTom-Api-Key": key,
    "TomTom-Api-Version": init.version,
    "Accept-Language": "pt-BR",
  };
  if (init.attributes) headers.Attributes = init.attributes;
  if (init.body) headers["Content-Type"] = "application/json";
  // prazo curto: uma TomTom lenta não segura a requisição (nem o Worker) indefinidamente
  const res = await fetch(`${base()}${path}`, {
    method: init.method ?? "GET",
    body: init.body,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`tomtom_${res.status}`);
  return res.json();
}

/** Centro de uma cidade, bairro ou endereço no Brasil. */
export async function geocodeArea(query: string): Promise<{ title: string; center: LonLat } | null> {
  const params = new URLSearchParams({ query, countryCodesIso2: "BR", maxResults: "1" });
  const data = await request(`/places/geocode?${params}`, { version: "2", attributes: "results(title, position)" });
  const first = data?.results?.[0];
  const coords = first?.position?.coordinates;
  if (!first || !Array.isArray(coords) || coords.length !== 2) return null;
  return { title: String(first.title ?? query), center: [Number(coords[0]), Number(coords[1])] };
}

const isHttpUrl = (value: string) => {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
};

interface RawPlace {
  id?: string;
  title?: string;
  subtitles?: string[];
  poiTypes?: { name?: string; role?: string }[];
  position?: { coordinates?: number[] };
  contacts?: { phones?: string[]; websites?: string[] }[] | { phones?: string[]; websites?: string[] };
}

function toLead(p: RawPlace): Lead | null {
  const coords = p.position?.coordinates;
  if (!p.id || !p.title || !Array.isArray(coords) || coords.length !== 2) return null;
  const contacts = Array.isArray(p.contacts) ? p.contacts : p.contacts ? [p.contacts] : [];
  const subtitles = (p.subtitles ?? []).filter((s) => s && s !== "Brasil" && s !== "Brazil");
  const preferred = p.poiTypes?.find((t) => t.role === "preferred") ?? p.poiTypes?.[0];
  return {
    id: p.id,
    name: p.title,
    category: preferred?.name ?? null,
    address: subtitles.join(" · "),
    position: [Number(coords[0]), Number(coords[1])],
    phones: [...new Set(contacts.flatMap((c) => c.phones ?? []))].slice(0, 3),
    websites: [...new Set(contacts.flatMap((c) => c.websites ?? []).map(isHttpUrl).filter((u): u is string => !!u))].slice(0, 2),
  };
}

/** Busca estabelecimentos num círculo (máximo de 100 por requisição, sem paginação). */
export async function discover(input: { query: string; poiTypes?: readonly string[]; center: LonLat; radius: number }): Promise<Lead[]> {
  const filters: Record<string, unknown> = {
    countryCodesIso2: ["BR"],
    geometry: { type: "circle", center: input.center, radiusInMeters: Math.round(input.radius) },
  };
  if (input.poiTypes?.length) filters.poiTypes = input.poiTypes;
  const data = await request("/places/discover", {
    method: "POST",
    version: "3",
    attributes: "results(id, title, subtitles, poiTypes(name, role), position, contacts)",
    body: JSON.stringify({ query: input.query, origin: { type: "point", coordinates: input.center }, maxResults: 100, filters }),
  });
  return ((data?.results ?? []) as RawPlace[]).map(toLead).filter((l): l is Lead => !!l);
}

let credits: { text: string; until: number } | null = null;

/**
 * Créditos exigidos pela TomTom (cl. 17.3), gerados pela API de copyright.
 * O texto (não são resultados de busca) fica 12 h em memória: evita uma chamada extra a cada busca.
 */
export async function attribution(): Promise<string> {
  if (credits && credits.until > Date.now()) return credits.text;
  try {
    const data = await request("/copyrights/caption.json?apiVersion=1", { version: "1" });
    const text = typeof data?.copyrightsCaption === "string" && data.copyrightsCaption.length <= 200 ? data.copyrightsCaption : null;
    if (!text) return FALLBACK_ATTRIBUTION;
    credits = { text, until: Date.now() + 12 * 3600_000 };
    return text;
  } catch {
    return FALLBACK_ATTRIBUTION;
  }
}
