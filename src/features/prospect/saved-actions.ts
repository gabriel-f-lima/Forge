"use server";

import { createClient } from "@/lib/supabase/server";

/** Busca salva: só o pedido. Refazer consulta a TomTom de novo (gasta a cota normal). */
export interface SavedQuery {
  id: string;
  label: string;
  category_id: string | null;
  query: string | null;
  place: string | null;
  areas: { lon: number; lat: number; label?: string }[];
  created_at: string;
}

const ERRORS: Record<string, string> = {
  saved_limit: "Você já tem 20 buscas salvas. Apague uma para salvar outra.",
  rate_limited: "Muitas buscas salvas em pouco tempo. Tente de novo mais tarde.",
  invalid_saved_query: "Não deu para salvar esta busca.",
};

export async function prospectSavedList(): Promise<SavedQuery[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("prospect_saved_list");
  return error || !Array.isArray(data) ? [] : (data as SavedQuery[]);
}

export async function prospectSavedAdd(input: {
  label: unknown;
  categoryId: unknown;
  query: unknown;
  place: unknown;
  areas: unknown;
}): Promise<{ ok: true; list: SavedQuery[] } | { ok: false; error: string }> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Sua sessão expirou. Entre de novo." };
  const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const areas = Array.isArray(input.areas)
    ? input.areas.slice(0, 3).flatMap((a) => {
        const o = a as { lon?: unknown; lat?: unknown; label?: unknown };
        return typeof o.lon === "number" && typeof o.lat === "number" && Number.isFinite(o.lon) && Number.isFinite(o.lat)
          ? [{ lon: Math.round(o.lon * 1e5) / 1e5, lat: Math.round(o.lat * 1e5) / 1e5, ...(str(o.label, 80) ? { label: str(o.label, 80) } : {}) }]
          : [];
      })
    : [];
  const { error } = await supabase.rpc("prospect_saved_add", {
    p_label: str(input.label, 80),
    p_category: str(input.categoryId, 40),
    p_query: str(input.query, 60),
    p_place: str(input.place, 80),
    p_areas: areas,
  });
  if (error) {
    const key = Object.keys(ERRORS).find((k) => error.message.includes(k));
    return { ok: false, error: key ? ERRORS[key] : "Não deu para salvar agora. Tente de novo." };
  }
  return { ok: true, list: await prospectSavedList() };
}

export async function prospectSavedDelete(id: unknown): Promise<SavedQuery[]> {
  const supabase = await createClient();
  if (!supabase || typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return prospectSavedList();
  await supabase.rpc("prospect_saved_delete", { p_id: id });
  return prospectSavedList();
}
