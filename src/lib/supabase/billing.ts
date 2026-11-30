import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

export type BillingResult<T> = { data: T | null; error: { message?: string; code?: string } | null; status: number };
export type BillingDb = <T = unknown>(action: string, args: Record<string, unknown>) => Promise<BillingResult<T>>;

/**
 * Porta do servidor para as funções de pagamento (webhook do Asaas, pedido e cancelamento).
 * Usa a mesma chave publishable do resto do site e prova quem é com o segredo
 * BILLING_DB_SECRET (secret do Worker), que só abre billing_server. Nunca no navegador.
 */
export function billingDb(): BillingDb | null {
  const config = supabaseConfig();
  const secret = process.env.BILLING_DB_SECRET?.trim();
  if (!config || !secret) return null;
  const client = createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return async (action, args) => {
    const res = await client.rpc("billing_server", { p_secret: secret, p_action: action, p_args: args });
    return { data: res.data, error: res.error, status: res.status };
  };
}
