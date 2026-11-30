"use server";

import { revalidatePath } from "next/cache";
import { routes } from "@/config/site";
import { billingDb } from "@/lib/supabase/billing";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

/**
 * Ensina ao banco o segredo que o Worker tem (BILLING_DB_SECRET): o servidor manda e o banco
 * guarda só o hash. Exige admin com 2 fatores (o banco confere). Nada é copiado à mão.
 */
export async function connectBillingAction(): Promise<Result> {
  const secret = process.env.BILLING_DB_SECRET?.trim() ?? "";
  if (secret.length < 32) return { ok: false, error: "Cadastre BILLING_DB_SECRET no Worker (32 caracteres ou mais) e publique de novo." };
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase não configurado." };
  const { error } = await supabase.rpc("billing_admin_connect", { p_secret: secret });
  if (error) {
    if (/mfa_required/.test(error.message)) return { ok: false, error: "Confirme de novo o código do app autenticador (recarregue a página)." };
    if (/forbidden/.test(error.message)) return { ok: false, error: "Acesso negado." };
    if (/function|schema cache/i.test(error.message)) return { ok: false, error: "Rode a migração 20261208000000_billing_connect.sql no Supabase." };
    return { ok: false, error: `Não foi possível conectar: ${error.message.slice(0, 120)}` };
  }
  // confere na hora pelo mesmo caminho que o pagamento usa
  const ping = await billingDb()?.("ping", {});
  revalidatePath(routes.admin);
  return ping?.data === "ok" ? { ok: true } : { ok: false, error: "Gravado, mas o teste falhou. Recarregue a página e confira." };
}
