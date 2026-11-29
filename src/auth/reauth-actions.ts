"use server";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const SESSION: Result = { ok: false, error: "Sua sessão expirou. Entre de novo." };

async function sessionEmail() {
  const supabase = await createClient();
  const { data } = (await supabase?.auth.getClaims()) ?? {};
  const email = typeof data?.claims.email === "string" ? data.claims.email : null;
  return supabase && email ? { supabase, email } : null;
}

/**
 * Confirmação de identidade para ações sensíveis (dados de pagamento, 2 fatores do admin):
 * envia um código ao e-mail da conta. Ao conferir, a sessão ganha um login recente,
 * que o banco exige por até 10 minutos.
 */
export async function sendReauthCodeAction(): Promise<Result> {
  const ctx = await sessionEmail();
  if (!ctx) return SESSION;
  const { error } = await ctx.supabase.auth.signInWithOtp({ email: ctx.email, options: { shouldCreateUser: false } });
  if (!error) return { ok: true };
  return { ok: false, error: error.status === 429 ? "Aguarde um minuto para pedir outro código." : "Não foi possível enviar o código." };
}

export async function verifyReauthCodeAction(code: unknown): Promise<Result> {
  const ctx = await sessionEmail();
  if (!ctx) return SESSION;
  const token = typeof code === "string" ? code.replace(/\s/g, "") : "";
  if (!/^\d{6,10}$/.test(token)) return { ok: false, error: "Digite apenas os números do código." };
  const { error } = await ctx.supabase.auth.verifyOtp({ email: ctx.email, token, type: "email" });
  return error ? { ok: false, error: "Código inválido ou expirado." } : { ok: true };
}
