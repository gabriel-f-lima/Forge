import { getSession } from "@/auth";
import { runAgentTurn } from "@/features/agent/chat";
import { prepareHistory, type ChatTurn } from "@/features/agent/prompt";
import { agentEffort, agentError, agentErrorStatus, agentSystem, parseUsage } from "@/features/agent/server";
import { sitesContext } from "@/features/sites/server";
import { AiError, anthropicConfigured, type AiErrorCode } from "@/integrations/anthropic";
import { json, sameOrigin, UUID } from "@/lib/http/same-origin";

const AI_ERRORS: Record<AiErrorCode, string> = {
  ai_not_configured: "O Agente ainda não está ligado (falta a chave da IA no servidor).",
  ai_auth: "A IA está indisponível agora. Tente de novo mais tarde.",
  ai_credit: "A IA está indisponível agora. Tente de novo mais tarde.",
  ai_model: "A IA está indisponível agora. Tente de novo mais tarde.",
  ai_rate: "Muitos pedidos à IA agora. Espere um minuto e tente de novo.",
  ai_overloaded: "A IA está sobrecarregada no momento. Tente de novo em instantes.",
  ai_timeout: "A IA demorou demais para responder. Tente de novo.",
  ai_refused: "O Agente não pode ajudar com esse pedido. Reformule e tente de novo.",
  ai_truncated: "A resposta ficou grande demais. Peça em partes menores.",
  ai_invalid: "A IA não respondeu. Tente de novo.",
  ai_failed: "Não foi possível falar com a IA agora. Tente de novo.",
};

/** O banco guarda até 24.000 caracteres por resposta. */
const MAX_REPLY = 23_800;

/**
 * Uma mensagem para o Agente FORGE. Responde em linhas JSON:
 * { start } → { delta }… ({ tool })… → { done } ou { error }.
 * O banco confere plano, limites e dono da conversa antes de chamar a IA.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const raw = await request.text();
  if (raw.length > 40_000) return json(413, { error: "Mensagem grande demais." });
  let body: { conversationId?: unknown; message?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "Pedido inválido." });
  }
  const cid = body.conversationId ?? null;
  if (cid !== null && (typeof cid !== "string" || !UUID.test(cid))) return json(400, { error: "Conversa não encontrada." });
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 8000) return json(400, { error: agentError("invalid_message") });
  if (!anthropicConfigured()) return json(503, { error: AI_ERRORS.ai_not_configured });

  const [ctx, session] = await Promise.all([sitesContext(), getSession()]);
  if (!ctx || !session) return json(401, { error: agentError("not_authenticated") });
  const { data: started, error } = await ctx.supabase.rpc("agent_send_start", { cid, content: message });
  if (error) return json(agentErrorStatus(error.message), { error: agentError(error.message) });

  const conversationId = String(started.conversation_id);
  const isNew = cid === null;
  const history = prepareHistory((Array.isArray(started.history) ? started.history : []) as ChatTurn[]);
  const usage = parseUsage(started.usage);
  const effort = agentEffort(session);
  const system = await agentSystem(ctx.supabase, session);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // se a pessoa sair da página, a resposta continua e é salva na conversa
      let open = true;
      const send = (event: object) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false;
        }
      };
      send({ start: { id: conversationId, title: String(started.title ?? "") }, usage, effort });
      try {
        if (!history.length) throw new AiError("ai_invalid");
        const result = await runAgentTurn({ system, history, effort, onText: (delta) => send({ delta }), onTool: (tool) => send({ tool }) });
        let text = result.text.trim();
        if (result.truncated || text.length > MAX_REPLY) text = `${text.slice(0, MAX_REPLY)}\n\n_(Resposta cortada por ser longa demais. Peça a continuação.)_`;
        const { error: saveError } = await ctx.supabase.rpc("agent_save_reply", { cid: conversationId, content: text, tokens_in: result.tokensIn, tokens_out: result.tokensOut });
        if (saveError) console.error("[agente] não salvou a resposta:", saveError.message.slice(0, 200));
        send({ done: true, text });
      } catch (e) {
        await ctx.supabase.rpc("agent_turn_failed", { cid: conversationId });
        if (!(e instanceof AiError)) console.error("[agente] falha:", e instanceof Error ? e.message.slice(0, 300) : e);
        send({ error: e instanceof AiError ? AI_ERRORS[e.code] : AI_ERRORS.ai_failed, removed: isNew });
      } finally {
        if (open) controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
