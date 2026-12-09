"use server";

import { DEMO_ALLOWED } from "@/features/demo/data";
import { forgetDemoSnapshot } from "@/features/demo/server";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const ERRORS: Record<string, string> = {
  mfa_required: "Confirme de novo o código do app autenticador (recarregue a página).",
  forbidden: "Acesso negado.",
  not_found: "Essa busca saiu do cache. Recarregue a página e escolha outra.",
};
const fail = (message: string): Result => {
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  return { ok: false, error: key ? ERRORS[key] : "Não foi possível salvar. Tente de novo." };
};

/** Fixa a busca da demonstração (/demo) ou volta para a escolha automática (null). */
export async function setDemoSearchAction(key: unknown): Promise<Result> {
  if (key !== null && (typeof key !== "string" || !key.startsWith("d1|") || key.length > 300)) return fail("not_found");
  const supabase = await createClient();
  if (!supabase) return fail("forbidden");
  const { error } = await supabase.rpc("admin_set_prospect_demo", { p_key: key });
  if (error) return fail(error.message);
  await forgetDemoSnapshot();
  return { ok: true };
}

export interface DemoCandidate {
  key: string;
  what: string;
  radius: number;
  total: number;
  no_site: number;
  searched_at: string;
  pinned: boolean;
}

/** Buscas do cache que podem ir para a demonstração (só o resumo, sem dados das empresas). */
export async function listDemoCandidates(): Promise<{ pinnedKey: string | null; items: DemoCandidate[] } | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("admin_prospect_demo_list", { allowed: DEMO_ALLOWED });
  if (error || !data) return null;
  return { pinnedKey: typeof data.pinned_key === "string" ? data.pinned_key : null, items: (Array.isArray(data.items) ? data.items : []) as DemoCandidate[] };
}
