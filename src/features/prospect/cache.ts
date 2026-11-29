import { discover, type Lead, type LonLat } from "@/integrations/tomtom";
import type { createClient } from "@/lib/supabase/server";

/**
 * Cache de 30 dias da prospecção, compartilhado entre buscas iguais.
 * Liga só com o secret PROSPECT_CACHE_SECRET — os termos da TomTom exigem
 * acordo por escrito para guardar resultados. Cada entrada é assinada com
 * HMAC-SHA256: o que não confere é descartado e buscado de novo.
 */
type Supabase = NonNullable<Awaited<ReturnType<typeof createClient>>>;

const secret = () => process.env.PROSPECT_CACHE_SECRET?.trim() || null;
export const cacheEnabled = () => Boolean(secret());

const encoder = new TextEncoder();

async function sign(key: string, body: string, value: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", encoder.encode(value), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", k, encoder.encode(`${key}\n${body}`));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Comparação em tempo constante (não vaza quanto da assinatura bateu). */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export interface DiscoverInput {
  query: string;
  poiTypes?: readonly string[];
  center: LonLat;
  radius: number;
}

/** Tipo + ponto + raio. Não inclui nada de quem pesquisou. */
export function cacheKey({ query, poiTypes, center, radius }: DiscoverInput): string {
  const what = poiTypes?.length ? [...poiTypes].sort().join(",") : `q:${query.toLowerCase().normalize("NFC")}`;
  return `d1|${what}|${center[0].toFixed(4)},${center[1].toFixed(4)}|${Math.round(radius)}`;
}

/** Discover com cache (quando ligado). `cached` diz se veio do cache. */
export async function cachedDiscover(supabase: Supabase, input: DiscoverInput): Promise<{ leads: Lead[]; cached: boolean }> {
  const value = secret();
  if (!value) return { leads: await discover(input), cached: false };

  // o resultado vai como texto exato ({ body }): o jsonb reordena chaves e quebraria a assinatura
  const key = cacheKey(input);
  const { data } = await supabase.rpc("prospect_cache_get", { cache_key: key });
  const stored = data?.payload?.body;
  if (typeof stored === "string" && typeof data.signature === "string" && same(await sign(key, stored, value), data.signature)) {
    const leads = JSON.parse(stored);
    if (Array.isArray(leads)) return { leads: leads as Lead[], cached: true };
  }

  const leads = await discover(input);
  const body = JSON.stringify(leads);
  // falha ao gravar não derruba a busca: só perde o reaproveitamento
  await supabase.rpc("prospect_cache_put", { cache_key: key, cache_payload: { body }, cache_signature: await sign(key, body, value) });
  return { leads, cached: false };
}
