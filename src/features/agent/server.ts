import type Anthropic from "@anthropic-ai/sdk";
import type { Session } from "@/auth";
import { libraryDocs } from "@/content/library";
import { allPlans } from "@/data/plans";
import { formatPlanFirst, formatPlanPrice } from "@/domain/plans";
import type { Supabase } from "@/features/sites/server";
import type { AgentEffort, ToolRunner } from "./chat";
import { type AgentContext, type AgentModule, type AgentSite, coreInstructions, moduleInstructions, pickModules, userContext } from "./prompt";
import { findSite, NEW_SITE_TOOL, runTool, SITE_TOOL, siteText, STACK_TOOL } from "./tools";

/** Mensagens para os erros das funções do banco do agente. */
const ERRORS: Record<string, string> = {
  not_authenticated: "Sua sessão expirou. Entre de novo.",
  plan_required: "O Agente FORGE faz parte dos planos Explorer, Builder e Forge.",
  limit_agent_monthly: "Você usou a cota do Agente deste mês. Ela renova no dia 1º (horário de Brasília).",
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
  if (/limit_agent_monthly|rate_limited/.test(message)) return 429;
  if (/agent_busy/.test(message)) return 409;
  if (/not_found/.test(message)) return 404;
  if (/not_authenticated/.test(message)) return 401;
  return 400;
}

export const agentEffort = (session: Session): AgentEffort => (session.plan === "forge" || session.isAdmin ? "high" : "low");

/** Cota do mês em "mensagens médias" (o banco mede em tokens: 1 mensagem média = 20.000 créditos). */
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
  allPlans.map((p) => {
    const first = formatPlanFirst(p);
    return { name: p.name, price: first ? `1º pagamento ${first}, depois ${formatPlanPrice(p)}/mês` : `${formatPlanPrice(p)}/mês`, features: p.features };
  });

/**
 * Instruções divididas por assunto: a base vai sempre; as partes (sites, stack, clientes, FORGE, planos)
 * e as ferramentas delas só quando a conversa pede. ler_site só alcança os sites da própria pessoa.
 */
export async function loadAgent(
  supabase: Supabase,
  session: Session,
  questions: string[],
): Promise<{ system: Anthropic.TextBlockParam[]; tools: Anthropic.Tool[]; runTool: ToolRunner; modules: AgentModule[] }> {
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
    // só chega aqui com plano que tem o Agente (o banco recusa os planos só de prospecção)
    plan: session.isAdmin ? "admin" : session.plan === "forge" ? "forge" : session.plan === "builder" ? "builder" : "explorer",
    sites,
    today: today(),
  };
  const modules = pickModules(questions, sites.map((s) => s.name));
  const guides = modules.includes("forge") ? libraryDocs.filter((d) => d.status === "publicado").map((d) => ({ href: `/biblioteca/${d.slug}`, title: d.title })) : [];
  const extra = moduleInstructions(modules, guides, modules.includes("planos") ? planInfo() : []);
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: coreInstructions(), ...(extra ? {} : { cache_control: { type: "ephemeral" as const } }) },
    ...(extra ? [{ type: "text" as const, text: extra, cache_control: { type: "ephemeral" as const } }] : []),
    { type: "text", text: userContext(ctx) },
  ];
  const tools: Anthropic.Tool[] = [];
  if (modules.includes("stack")) tools.push(STACK_TOOL);
  if (modules.includes("sites") || modules.includes("clientes")) tools.push(SITE_TOOL);
  if (modules.includes("sites")) tools.push(NEW_SITE_TOOL);

  const run: ToolRunner = async (name, input) => {
    if (!tools.some((t) => t.name === name)) return { ok: false, content: "Ferramenta indisponível nesta conversa. Responda sem ela." };
    if (name !== SITE_TOOL.name) return runTool(name, input);
    const site = findSite(sites, (input as { site?: unknown } | null)?.site);
    if (!site) return { ok: false, content: `Site não encontrado. Sites da pessoa: ${sites.map((s) => s.name).join(", ") || "nenhum"}.` };
    const { data: full, error } = await supabase.rpc("get_site", { sid: site.id });
    if (error || !full) return { ok: false, content: "Não foi possível ler este site agora." };
    return { ok: true, content: siteText({ name: site.name, niche: site.niche, doc: full.doc }) };
  };
  return { system, tools, runTool: run, modules };
}
