import { getSession } from "@/auth";
import { generateSite } from "@/features/sites/ai";
import { MOTION_PLANS, parseSiteDoc } from "@/features/sites/doc";
import { siteError, sitesContext } from "@/features/sites/server";
import { parseStyleChoice } from "@/features/sites/styles";
import { carryOverImages, composeSite } from "@/features/sites/templates";
import { AiError, anthropicConfigured, SITE_MODEL, SITE_MODEL_PRO, type AiErrorCode } from "@/integrations/anthropic";
import { json, sameOrigin, UUID } from "@/lib/http/same-origin";

const AI_ERRORS: Record<AiErrorCode, string> = {
  ai_not_configured: "A IA de texto ainda não está ligada (falta a chave da Anthropic no servidor).",
  ai_auth: "A chave da Anthropic foi recusada. Confira a ANTHROPIC_API_KEY no servidor.",
  ai_credit: "A conta da Anthropic está sem créditos. Adicione créditos no console da Anthropic.",
  ai_model: "O modelo de IA não está disponível para esta conta da Anthropic.",
  ai_rate: "Muitos pedidos à IA agora. Espere um minuto e tente de novo.",
  ai_overloaded: "A IA está sobrecarregada no momento. Tente de novo em instantes.",
  ai_timeout: "A IA demorou demais para responder. Tente de novo.",
  ai_refused: "A IA recusou o pedido. Ajuste as notas e tente de novo.",
  ai_truncated: "A resposta da IA veio incompleta. Tente de novo.",
  ai_invalid: "A IA respondeu fora do formato. Tente de novo.",
  ai_failed: "Não foi possível falar com a IA agora. Tente de novo.",
};

/**
 * Gera o site com IA (duas etapas) e salva. Responde em linhas JSON com o
 * progresso: { step } ... { done, doc, revision } ou { error }. `style`: "auto" (a IA escolhe
 * um Estilo FORGE pelo nicho), "livre" (cores só deste site) ou o id de um estilo.
 * Conta no limite de gerações do site (o banco confere plano, limite e frequência).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const { id } = await params;
  if (!UUID.test(id)) return json(404, { error: "Site não encontrado." });
  const raw = await request.text();
  if (raw.length > 4000) return json(413, { error: "Pedido grande demais." });
  let body: { notes?: unknown; revision?: unknown; style?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "Pedido inválido." });
  }
  if (!Number.isInteger(body.revision)) return json(400, { error: "Pedido inválido." });
  if (!anthropicConfigured()) return json(503, { error: AI_ERRORS.ai_not_configured });

  const [ctx, session] = await Promise.all([sitesContext(), getSession()]);
  if (!ctx || !session) return json(401, { error: "Sua sessão expirou. Entre de novo." });
  const { data: run, error } = await ctx.supabase.rpc("consume_site_ai_text", { sid: id });
  if (error) return json(error.message.includes("rate_limited") ? 429 : 400, { error: siteError(error.message) });

  // Criação do site (diretor de arte) com o modelo do plano: Forge (e admin) Opus 5.5 em "medium"
  // (teto de 10 mil tokens), Builder Haiku 5.5 em "max", Explorer Haiku 5.5 em "xhigh".
  // Os textos (redator) usam o modelo do Explorer em todos os planos: Haiku 5.5 em "xhigh".
  const pro = session.plan === "forge" || session.isAdmin;
  const writer = { model: SITE_MODEL, effort: "xhigh" as const };
  const ai = pro
    ? { model: SITE_MODEL_PRO, effort: "medium" as const, maxTokens: 10_000, writer }
    : { model: SITE_MODEL, effort: session.plan === "explorer" ? ("xhigh" as const) : ("max" as const), writer };
  // a IA falhou ou o resultado não foi salvo: a geração volta para a pessoa
  const giveBack = async () => {
    const { data: back, error: backError } = await ctx.supabase.rpc("release_site_ai_text", { sid: id, token: String(run.token ?? "") });
    if (backError) console.error("[sites] não devolveu a geração:", backError.message.slice(0, 200));
    return back === true;
  };
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: object) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        const name = String(run.name);
        const niche = typeof run.niche === "string" ? run.niche : null;
        const result = await generateSite(
          { name, niche, notes: typeof body.notes === "string" ? body.notes : "", ...ai, style: parseStyleChoice(body.style) },
          (step, info) => send({ step, ...info }),
        );
        send({ step: "save" });
        const { data: site, error: readError } = await ctx.supabase.rpc("get_site", { sid: id });
        const current = parseSiteDoc(site?.doc);
        if (readError || !current) throw new Error(readError?.message ?? "not_found");
        // dados do estabelecimento ficam como estão: só o dono confirma
        const doc = parseSiteDoc(composeSite({ name, plan: result.plan, content: result.content, business: current.business }))!;
        carryOverImages(current, doc);
        // animações: só nos planos Builder e Forge (o plano é o do dono do site)
        if (!MOTION_PLANS.includes(String(site?.limits?.plan))) doc.theme.motion = "none";
        const { data: saved, error: saveError } = await ctx.supabase.rpc("save_site_doc", { sid: id, new_doc: doc, expected_revision: body.revision });
        if (saveError) throw new Error(saveError.message);
        if (saved?.conflict) {
          await giveBack();
          send({ error: "O site mudou enquanto a IA trabalhava. Recarregue a página e tente de novo (a geração foi devolvida).", refunded: true });
        } else send({ done: true, doc, revision: Number(saved.revision), concept: result.concept, style: result.style?.id ?? null });
      } catch (e) {
        const refunded = await giveBack();
        send({ error: e instanceof AiError ? AI_ERRORS[e.code] : siteError(e), refunded });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
