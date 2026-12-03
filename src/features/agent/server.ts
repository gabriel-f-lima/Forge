import type Anthropic from "@anthropic-ai/sdk";
import type { Session } from "@/auth";
import { libraryDocs } from "@/content/library";
import { plans } from "@/data/plans";
import { formatPlanFirst, formatPlanPrice } from "@/domain/plans";
import type { Supabase } from "@/features/sites/server";
import type { AgentEffort, ToolRunner } from "./chat";
import { type AgentContext, type AgentSite, stableInstructions, userContext } from "./prompt";
import { findSite, NEW_SITE_TOOL, runTool, SITE_TOOL, siteText, STACK_TOOL } from "./tools";

/** Mensagens para os erros das funções do banco do agente. */
const ERRORS: Record<string, string> = {
  not_authenticated: "Sua sessão expirou. Entre de novo.",
  plan_required: "O Agente FORGE faz parte dos planos Explorer, Builder e Forge.",
  limit_agent_daily: "Você usou todas as mensagens do Agente de hoje. Amanhã (horário de Brasília) libera de novo.",
  rate_limited: "Muitas mensagens seguidas. Espere um minuto e envie de novo.",
  agent_busy: "A resposta anterior ainda está chegando. Espere terminar e envie de novo.",
  conversation_full: "Esta conversa ficou longa demais. Comece uma nova conversa.",
  invalid_message: "Escreva uma mensagem de até 8.000 caracteres.",
  invalid_title: "Escreva um nome para a conversa.",
  not_found: "Conversa não encontrada.",
};

export function agentError(message: unknown): string {
  const text = typeof message === "string" ? message : message instanceof Error ? message.message : "";
  const key = Object.keys(ERRORS).find((k) => text.includes(k));
  return key ? ERRORS[key] : "Não foi possível concluir agora. Tente de novo em instantes.";
}

export function agentErrorStatus(message: string): number {
  if (/plan_required/.test(message)) return 403;
  if (/limit_agent_daily|rate_limited/.test(message)) return 429;
  if (/agent_busy/.test(message)) return 409;
  if (/not_found/.test(message)) return 404;
  if (/not_authenticated/.test(message)) return 401;
  return 400;
}

export const agentEffort = (session: Session): AgentEffort => (session.plan === "forge" || session.isAdmin ? "high" : "low");

export interface AgentUsage {
  used: number;
  limit: number;
}

export function parseUsage(value: unknown): AgentUsage {
  const v = (value ?? {}) as Record<string, unknown>;
  return { used: Number(v.used) || 0, limit: Number(v.limit) || 0 };
}

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

type SiteRef = AgentSite & { id: string };

/** Planos como a IA deve conhecer (mesmos textos da página de planos). */
const planInfo = () =>
  plans.map((p) => {
    const first = formatPlanFirst(p);
    return { name: p.name, price: first ? `1º pagamento ${first}, depois ${formatPlanPrice(p)}/mês` : `${formatPlanPrice(p)}/mês`, features: p.features };
  });

/**
 * Instruções (parte fixa em cache + contexto da pessoa), ferramentas e quem as executa.
 * ler_site só alcança os sites da própria pessoa: a lista e a leitura passam pelo banco com a sessão dela.
 */
export async function loadAgent(supabase: Supabase, session: Session): Promise<{ system: Anthropic.TextBlockParam[]; tools: Anthropic.Tool[]; runTool: ToolRunner }> {
  const { data } = await supabase.rpc("list_sites");
  const sites: SiteRef[] = (Array.isArray(data) ? data : []).map((s: Record<string, unknown>) => ({
    id: String(s.id ?? ""),
    name: String(s.name ?? ""),
    niche: typeof s.niche === "string" ? s.niche : null,
    status: s.published ? (s.live ? "no ar" : "fora do ar") : "rascunho",
  }));
  const ctx: AgentContext = {
    // nome do perfil (nunca o e-mail ou parte dele)
    firstName: session.user.name.split(/\s+/)[0] ?? "",
    plan: session.isAdmin ? "admin" : session.plan === "forge" ? "forge" : session.plan === "explorer" ? "explorer" : "builder",
    sites,
    today: today(),
  };
  const guides = libraryDocs.filter((d) => d.status === "publicado").map((d) => ({ href: `/biblioteca/${d.slug}`, title: d.title }));
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: stableInstructions(guides, planInfo()), cache_control: { type: "ephemeral" } },
    { type: "text", text: userContext(ctx) },
  ];

  const run: ToolRunner = async (name, input) => {
    if (name !== SITE_TOOL.name) return runTool(name, input);
    const site = findSite(sites, (input as { site?: unknown } | null)?.site);
    if (!site) return { ok: false, content: `Site não encontrado. Sites da pessoa: ${sites.map((s) => s.name).join(", ") || "nenhum"}.` };
    const { data: full, error } = await supabase.rpc("get_site", { sid: site.id });
    if (error || !full) return { ok: false, content: "Não foi possível ler este site agora." };
    return { ok: true, content: siteText({ name: site.name, niche: site.niche, doc: full.doc }) };
  };
  return { system, tools: [STACK_TOOL, SITE_TOOL, NEW_SITE_TOOL], runTool: run };
}
