import { createClient } from "@supabase/supabase-js";

/**
 * Cliente do servidor de pagamentos (papel service_role), usado SÓ pelo webhook do Asaas,
 * pela criação do pedido e pelo cancelamento. A chave fica no secret SUPABASE_SECRET_KEY do
 * Worker — nunca no código, nunca em variável NEXT_PUBLIC_ e nunca no navegador. As funções
 * que ele chama (billing_*) não aceitam chamadas do navegador.
 */
export function serviceClient() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) return null;

  // Chaves novas (sb_secret_…) não são JWT: vão só no cabeçalho apikey, nunca como Bearer.
  // Em erro, registra quem respondeu (cabeçalhos da resposta, sem cookies) para o diagnóstico.
  const serverFetch: typeof fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith("sb_secret_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    const res = await fetch(input, { ...init, headers });
    if (res.status >= 400) {
      const info = [...res.headers].filter(([name]) => name !== "set-cookie").map(([name, value]) => `${name}=${value.slice(0, 80)}`);
      console.error("[supabase-servidor]", res.status, info.join(" | ").slice(0, 600));
    }
    return res;
  };

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: serverFetch },
  });
}
