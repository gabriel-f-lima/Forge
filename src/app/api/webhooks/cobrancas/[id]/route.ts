import { createClient } from "@supabase/supabase-js";
import { UUID } from "@/lib/http/same-origin";
import { deliverPush } from "@/features/payments/push";
import { supabaseConfig } from "@/lib/supabase/config";

/**
 * Avisos do Asaas de quem conectou a própria conta em Cobranças. Cada conexão tem um endereço
 * (/api/webhooks/cobrancas/<id>) e um token próprio (cabeçalho asaas-access-token), que o banco
 * confere pelo hash. Responde 200 para avisos que não interessam; 500 só em falha passageira
 * (o Asaas reenvia).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = request.headers.get("asaas-access-token") ?? "";
  if (!UUID.test(id) || token.length < 32 || token.length > 255) return new Response("Não autorizado", { status: 401 });
  const raw = await request.text();
  if (raw.length > 200_000) return new Response("Grande demais", { status: 413 });
  let event: { event?: unknown; payment?: unknown; subscription?: unknown } | null;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Inválido", { status: 400 });
  }
  const type = typeof event?.event === "string" ? event.event.slice(0, 60) : "";
  const data = type.startsWith("SUBSCRIPTION_") ? event?.subscription : event?.payment;
  const config = supabaseConfig();
  if (!config) return new Response("Indisponível", { status: 503 });
  const db = createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { data: accepted, error } = await db.rpc("pay_webhook", {
    p_conn: id,
    p_token: token,
    p_event: type,
    p_data: data && typeof data === "object" && !Array.isArray(data) ? data : {},
  });
  if (error) {
    console.error("[cobrancas] webhook", error.message?.slice(0, 200));
    return new Response("Erro", { status: 500 });
  }
  if (accepted !== true) return new Response("Não autorizado", { status: 401 });
  // venda paga: avisa no celular de quem ligou os avisos (falha aqui não faz o Asaas reenviar)
  if (type === "PAYMENT_RECEIVED" || type === "PAYMENT_CONFIRMED") await deliverPush(db, id, token);
  return Response.json({ ok: true });
}
