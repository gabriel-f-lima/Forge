import { createClient } from "@supabase/supabase-js";

/**
 * Cliente do servidor de pagamentos (papel service_role), usado SÓ pelo webhook do Asaas
 * e pela criação do pedido. A chave fica no secret SUPABASE_SECRET_KEY do Worker — nunca
 * no código, nunca em variável NEXT_PUBLIC_ e nunca no navegador. As funções que ele chama
 * (billing_*) não aceitam chamadas do navegador.
 */
export function serviceClient() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
