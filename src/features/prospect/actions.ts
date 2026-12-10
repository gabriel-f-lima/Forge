"use server";

import { checkAreaAccess, getSession } from "@/auth";
import { getArea } from "@/config/areas";
import { attribution, tomtomConfigured, type Lead, type LonLat } from "@/integrations/tomtom";
import { createClient } from "@/lib/supabase/server";
import { cachedDiscover, cachedGeocode } from "./cache";
import { prospectCategories, prospectLimits, SATURATED } from "./config";
import { distance, insideBrazil, snap, splitCell, type Cell } from "./geo";

export interface ProspectUsage {
  used: number;
  quota: number;
}

export interface ProspectLead extends Lead {
  distance: number;
}

export type ProspectResponse =
  | {
      ok: true;
      area: string;
      center: LonLat;
      leads: ProspectLead[];
      /** Ainda há mais empresas do que a busca conseguiu trazer. */
      saturated: boolean;
      requests: number;
      /** Quantas dessas requisições vieram do cache (sem chamar a TomTom). */
      cached: number;
      usage: ProspectUsage;
      attribution: string;
    }
  | { ok: false; error: string; usage?: ProspectUsage };

const UNAVAILABLE = "A prospecção está indisponível no momento. Tente novamente mais tarde.";
const FAILED = "Não foi possível buscar agora. Tente de novo em instantes.";

type Context =
  | { ok: true; limits: NonNullable<ReturnType<typeof prospectLimits>>; supabase: NonNullable<Awaited<ReturnType<typeof createClient>>> }
  | { ok: false; error: string };

/** Sessão, plano e cliente do banco — ou o motivo de não poder buscar. */
async function context(): Promise<Context> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Sua sessão expirou. Entre novamente para buscar." };
  const limits = prospectLimits(session.access, session.plan);
  if (!checkAreaAccess(getArea("prospeccao"), session).allowed || !limits) {
    return { ok: false, error: "A prospecção faz parte dos planos Prospecção, Explorer, Builder e Forge." };
  }
  const supabase = await createClient();
  if (!supabase || !tomtomConfigured()) return { ok: false, error: UNAVAILABLE };
  return { ok: true, limits, supabase };
}

type Supabase = NonNullable<Awaited<ReturnType<typeof createClient>>>;

/** Reserva requisições na cota do mês (atômico, no banco) antes de chamar a TomTom. */
async function reserve(supabase: Supabase, amount: number): Promise<(ProspectUsage & { ok: boolean }) | null> {
  const { data, error } = await supabase.rpc("consume_prospect_requests", { amount });
  if (error || !data) return null;
  return { ok: data.ok === true, used: Number(data.used ?? 0), quota: Number(data.quota ?? 0) };
}

/** Cada geocodificação custa na TomTom: o banco limita a 3× a cota do mês. */
async function allowGeocode(supabase: Supabase): Promise<boolean> {
  const { data, error } = await supabase.rpc("consume_prospect_geocode");
  return !error && data === true;
}
const GEOCODE_LIMIT = "Você atingiu o limite de buscas de local deste mês. A cota renova no dia 1º.";

const quotaMessage = (u: ProspectUsage) =>
  `Você usou ${u.used} de ${u.quota} requisições deste mês. A cota renova no dia 1º.`;

const text = (value: unknown, min: number, max: number) => {
  const s = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  return s.length >= min && s.length <= max ? s : null;
};

/** Centro em [lon, lat] vindo do navegador: só números finitos e dentro do Brasil. */
const toCenter = (value: unknown): LonLat | null => {
  if (!Array.isArray(value) || value.length !== 2 || !value.every((n) => typeof n === "number" && Number.isFinite(n))) return null;
  const center: LonLat = [value[0], value[1]];
  return insideBrazil(center) ? center : null;
};

/** Leva o mapa até uma cidade ou bairro (Forge e Prospecção Avançado). Não gasta a cota de busca. */
export async function prospectLocate(place: unknown): Promise<{ ok: true; title: string; center: LonLat } | { ok: false; error: string }> {
  const ctx = await context();
  if (!ctx.ok) return ctx;
  if (!ctx.limits.mapSelection) return { ok: false, error: "A escolha de área no mapa faz parte dos planos Forge e Prospecção Avançado." };
  const query = text(place, 2, 80);
  if (!query) return { ok: false, error: "Informe a cidade ou o bairro (ex.: Piracicaba, SP)." };
  if (!(await allowGeocode(ctx.supabase))) return { ok: false, error: GEOCODE_LIMIT };
  try {
    const area = await cachedGeocode(ctx.supabase, query);
    if (!area || !insideBrazil(area.center)) return { ok: false, error: "Não encontramos esse local no Brasil." };
    return { ok: true, ...area };
  } catch (e) {
    console.error("[prospect] localizar falhou:", e instanceof Error ? e.message : e);
    return { ok: false, error: FAILED };
  }
}

const toView = (leads: Iterable<Lead>, center: LonLat, radius: number): ProspectLead[] =>
  [...leads]
    .map((l) => ({ ...l, distance: Math.round(distance(center, l.position)) }))
    .filter((l) => l.distance <= radius * 1.02)
    .sort((a, b) => a.distance - b.distance);

/**
 * Busca inicial: 1 requisição, as 100 empresas mais próximas do centro.
 * O centro vem do nome do local (geocodificado) ou, no Forge e no Prospecção Avançado, do ponto escolhido no mapa.
 */
export async function prospectSearch(input: {
  place?: unknown;
  center?: unknown;
  areaLabel?: unknown;
  categoryId?: unknown;
  query?: unknown;
}): Promise<ProspectResponse> {
  const ctx = await context();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const fromMap = input.center !== undefined;
  if (fromMap && !ctx.limits.mapSelection) return { ok: false, error: "A escolha de área no mapa faz parte dos planos Forge e Prospecção Avançado." };
  const mapCenter = fromMap ? toCenter(input.center) : null;
  if (fromMap && !mapCenter) return { ok: false, error: "Escolha um ponto no Brasil tocando no mapa." };
  const place = fromMap ? null : text(input.place, 2, 80);
  if (!fromMap && !place) return { ok: false, error: "Informe a cidade ou o bairro (ex.: Piracicaba, SP)." };
  const category = prospectCategories.find((c) => c.id === input.categoryId);
  const freeText = category ? null : text(input.query, 2, 60);
  if (!category && !freeText) return { ok: false, error: "Escolha um nicho ou descreva o que procura." };

  if (!mapCenter && !(await allowGeocode(ctx.supabase))) return { ok: false, error: GEOCODE_LIMIT };

  try {
    const area = mapCenter
      ? { title: text(input.areaLabel, 1, 120) ?? "área escolhida no mapa", center: mapCenter }
      : await cachedGeocode(ctx.supabase, place!);
    if (!area || !insideBrazil(area.center)) {
      return { ok: false, error: "Não encontramos esse local no Brasil. Tente cidade e estado, ex.: Piracicaba, SP." };
    }

    const usage = await reserve(ctx.supabase, 1);
    if (!usage) return { ok: false, error: UNAVAILABLE };
    if (!usage.ok) return { ok: false, error: quotaMessage(usage), usage };

    const center = snap(area.center);
    const [{ leads, cached }, credits] = await Promise.all([
      cachedDiscover(ctx.supabase, { query: category?.query ?? freeText!, poiTypes: category?.poiTypes, center, radius: ctx.limits.radius }),
      attribution(),
    ]);
    return {
      ok: true,
      area: area.title,
      center,
      leads: toView(leads, center, ctx.limits.radius),
      saturated: leads.length >= SATURATED,
      requests: 1,
      cached: cached ? 1 : 0,
      usage,
      attribution: credits,
    };
  } catch (e) {
    console.error("[prospect] busca falhou:", e instanceof Error ? e.message : e);
    return { ok: false, error: FAILED };
  }
}

/**
 * Busca a área inteira dividindo-a em células menores (só com nicho da lista).
 * Cada célula é 1 requisição, reservada antes; células que saturam são
 * divididas de novo enquanto couber no limite do plano (Explorer e Prospecção Básico 2, Builder 4, Prospecção Avançado 6, Forge 10).
 */
export async function prospectSplit(input: { center: unknown; categoryId: unknown; area?: unknown }): Promise<ProspectResponse> {
  const ctx = await context();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const category = prospectCategories.find((c) => c.id === input.categoryId);
  if (!category) return { ok: false, error: "Escolha um nicho da lista para buscar a área inteira." };
  const raw = toCenter(input.center);
  if (!raw) return { ok: false, error: "Local inválido. Faça a busca de novo." };
  const center = snap(raw);

  const budget = ctx.limits.splitBudget;
  const found = new Map<string, Lead>();
  let queue: Cell[] = splitCell({ center, radius: ctx.limits.radius });
  let spent = 0;
  let fromCache = 0;
  let saturated = false;
  let usage: ProspectUsage | null = null;

  try {
    while (queue.length) {
      if (spent + queue.length > budget) {
        saturated = true;
        break;
      }
      const reserved = await reserve(ctx.supabase, queue.length);
      if (!reserved) return { ok: false, error: UNAVAILABLE };
      usage = reserved;
      if (!reserved.ok) {
        if (spent === 0) return { ok: false, error: quotaMessage(reserved), usage: reserved };
        saturated = true;
        break;
      }
      spent += queue.length;

      const cells = queue;
      const results = await Promise.all(
        cells.map((cell) =>
          cachedDiscover(ctx.supabase, { query: category.query, poiTypes: category.poiTypes, center: cell.center, radius: cell.radius }),
        ),
      );
      const next: Cell[] = [];
      results.forEach(({ leads: list, cached }, i) => {
        if (cached) fromCache++;
        list.forEach((lead) => found.set(lead.id, lead));
        if (list.length < SATURATED) return;
        if (spent + next.length + 4 <= budget) next.push(...splitCell(cells[i]));
        else saturated = true;
      });
      queue = next;
    }

    return {
      ok: true,
      area: text(input.area, 1, 120) ?? "Área escolhida",
      center,
      leads: toView(found.values(), center, ctx.limits.radius),
      saturated,
      requests: spent,
      cached: fromCache,
      usage: usage ?? { used: 0, quota: 0 },
      attribution: await attribution(),
    };
  } catch (e) {
    console.error("[prospect] divisão falhou:", e instanceof Error ? e.message : e);
    return { ok: false, error: FAILED, usage: usage ?? undefined };
  }
}
