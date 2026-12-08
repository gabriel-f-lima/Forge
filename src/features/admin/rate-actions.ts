"use server";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ERRORS: Record<string, string> = {
  mfa_required: "Confirme de novo o código do app autenticador (recarregue a página).",
  forbidden: "Acesso negado.",
  invalid_rate: "Porcentagem inválida.",
  not_found: "Afiliado não encontrado.",
};
const fail = (message: string): Result => {
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  return { ok: false, error: key ? ERRORS[key] : "Não foi possível salvar. Tente de novo." };
};

/**
 * Porcentagem combinada com o afiliado (40 ou 50) ou null para voltar à escada normal.
 * Vale só para pagamentos futuros; o banco usa a maior entre a combinada e a da escada.
 */
export async function setAffiliateMinRateAction(affiliate: unknown, rate: unknown): Promise<Result> {
  if (typeof affiliate !== "string" || !UUID.test(affiliate)) return fail("not_found");
  if (rate !== null && rate !== 40 && rate !== 50) return fail("invalid_rate");
  const supabase = await createClient();
  if (!supabase) return fail("forbidden");
  const { error } = await supabase.rpc("admin_set_affiliate_min_rate", { aff: affiliate, p_rate: rate });
  return error ? fail(error.message) : { ok: true };
}
