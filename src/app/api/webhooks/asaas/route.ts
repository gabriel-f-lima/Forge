import { handleAsaasEvent } from "@/features/billing/webhook";
import { billingDb } from "@/lib/supabase/billing";

/** Comparação em tempo constante (não vaza quanto do token bateu). */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Avisos do Asaas. Só aceita quem envia o token configurado no webhook (cabeçalho
 * asaas-access-token = secret ASAAS_WEBHOOK_TOKEN). Responde 200 para avisos que não
 * interessam; 500 só em falha passageira (o Asaas reenvia).
 */
export async function POST(request: Request) {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
  const token = request.headers.get("asaas-access-token") ?? "";
  if (!expected || expected.length < 32 || !same(token, expected)) return new Response("Não autorizado", { status: 401 });
  const raw = await request.text();
  if (raw.length > 200_000) return new Response("Grande demais", { status: 413 });
  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Inválido", { status: 400 });
  }
  const bill = billingDb();
  if (!bill) {
    console.error("[asaas] webhook sem BILLING_DB_SECRET (ou sem SUPABASE_URL/SUPABASE_PUBLISHABLE_KEY)");
    return new Response("Indisponível", { status: 503 });
  }
  // registra o aviso (o painel admin mostra o último recebido); falha aqui não impede o resto
  const type = (event as { event?: unknown } | null)?.event;
  await bill("event_seen", { type: typeof type === "string" ? type : "?" }).catch(() => null);
  try {
    await handleAsaasEvent(bill, event);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[asaas] webhook", e instanceof Error ? e.message.slice(0, 300) : e);
    return new Response("Erro", { status: 500 });
  }
}
