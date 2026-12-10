"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const ERRORS: Record<string, string> = {
  mfa_required: "Confirme de novo o código do app autenticador (recarregue a página).",
  forbidden: "Acesso negado.",
  invalid_costs: "Confira os valores: números de 0 a R$ 10.000 por plano e até 20 custos fixos, cada um com nome.",
};
const fail = (message: string): Result => {
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  return { ok: false, error: key ? ERRORS[key] : "Não foi possível salvar. Tente de novo." };
};

const cents = (v: unknown) => (Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= 100_000_000 ? (v as number) : null);

/** Salva os custos usados no lucro (base da comissão). O banco exige admin com 2 fatores e registra a mudança. */
export async function saveAffiliateCostsAction(planCosts: unknown, items: unknown): Promise<Result> {
  const pc = planCosts as { explorer?: unknown; builder?: unknown; forge?: unknown; prospect_basic?: unknown; prospect_pro?: unknown } | null;
  const explorer = cents(pc?.explorer);
  const builder = cents(pc?.builder);
  const forge = cents(pc?.forge);
  const prospect_basic = cents(pc?.prospect_basic);
  const prospect_pro = cents(pc?.prospect_pro);
  const costs = [explorer, builder, forge, prospect_basic, prospect_pro];
  if (costs.some((c) => c === null || c > 1_000_000) || !Array.isArray(items) || items.length > 20) return fail("invalid_costs");
  const clean: { name: string; cents: number }[] = [];
  for (const it of items) {
    const name = typeof it?.name === "string" ? it.name.trim().slice(0, 60) : "";
    const value = cents(it?.cents);
    if (!name || value === null) return fail("invalid_costs");
    clean.push({ name, cents: value });
  }
  const supabase = await createClient();
  if (!supabase) return fail("forbidden");
  const { error } = await supabase.rpc("admin_set_affiliate_costs", { p_plan_costs: { explorer, builder, forge, prospect_basic, prospect_pro }, p_fixed_items: clean });
  if (error) return fail(error.message);
  revalidatePath("/admin/afiliados");
  return { ok: true };
}
