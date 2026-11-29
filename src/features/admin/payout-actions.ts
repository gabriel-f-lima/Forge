"use server";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PERIOD = /^\d{4}-\d{2}-(01|15)$/;
const ERRORS: Record<string, string> = {
  mfa_required: "Confirme de novo o código do app autenticador (recarregue a página).",
  forbidden: "Acesso negado.",
  invalid_period: "Esse repasse ainda não venceu ou a data é inválida.",
  affiliate_blocked: "Afiliado suspenso ou encerrado: repasse barrado.",
  already_paid: "Esse repasse já está marcado como pago.",
  nothing_to_pay: "Não há valor a pagar nesse repasse.",
  amount_changed: "O valor mudou (estorno ou nova comissão). Recarregue a página e confira antes de pagar.",
  too_late: "Só dá para desfazer em até 7 dias.",
  not_found: "Não encontrado.",
};
const fail = (message: string): Result => {
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  return { ok: false, error: key ? ERRORS[key] : "Não foi possível salvar. Tente de novo." };
};

/** Marca o repasse como pago com o valor exato que estava na tela (o banco recalcula e confere). */
export async function markPayoutAction(affiliate: unknown, period: unknown, expectedCents: unknown): Promise<Result> {
  if (typeof affiliate !== "string" || !UUID.test(affiliate) || typeof period !== "string" || !PERIOD.test(period)) return fail("not_found");
  if (!Number.isSafeInteger(expectedCents) || (expectedCents as number) <= 0) return fail("nothing_to_pay");
  const supabase = await createClient();
  if (!supabase) return fail("forbidden");
  const { error } = await supabase.rpc("admin_mark_payout", { aff: affiliate, period, p_expected: expectedCents });
  return error ? fail(error.message) : { ok: true };
}

/** Desfaz um "pago" marcado por engano (até 7 dias; fica registrado). */
export async function unmarkPayoutAction(payout: unknown): Promise<Result> {
  if (typeof payout !== "string" || !UUID.test(payout)) return fail("not_found");
  const supabase = await createClient();
  if (!supabase) return fail("forbidden");
  const { error } = await supabase.rpc("admin_unmark_payout", { payout });
  return error ? fail(error.message) : { ok: true };
}
