import type Anthropic from "@anthropic-ai/sdk";
import type { Session } from "@/auth";
import { libraryDocs } from "@/content/library";
import type { Supabase } from "@/features/sites/server";
import type { AgentEffort } from "./chat";
import { type AgentContext, type AgentSite, stableInstructions, userContext } from "./prompt";

/** Mensagens para os erros das funções do banco do agente. */
const ERRORS: Record<string, string> = {
  not_authenticated: "Sua sessão expirou. Entre de novo.",
  plan_required: "O Agente FORGE faz parte dos planos Builder e Forge.",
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

/** Instruções: parte fixa (em cache) + contexto da pessoa (nome, plano e sites). */
export async function agentSystem(supabase: Supabase, session: Session): Promise<Anthropic.TextBlockParam[]> {
  const { data } = await supabase.rpc("list_sites");
  const sites: AgentSite[] = (Array.isArray(data) ? data : []).map((s: Record<string, unknown>) => ({
    name: String(s.name ?? ""),
    niche: typeof s.niche === "string" ? s.niche : null,
    status: s.published ? (s.live ? "no ar" : "fora do ar") : "rascunho",
  }));
  const ctx: AgentContext = {
    // nome do perfil (nunca o e-mail ou parte dele)
    firstName: session.user.name !== session.user.email.split("@")[0] ? (session.user.name.split(/\s+/)[0] ?? "") : "",
    plan: session.isAdmin ? "admin" : session.plan === "forge" ? "forge" : "builder",
    sites,
    today: today(),
  };
  const guides = libraryDocs.filter((d) => d.status === "publicado").map((d) => ({ href: `/biblioteca/${d.slug}`, title: d.title }));
  return [
    { type: "text", text: stableInstructions(guides), cache_control: { type: "ephemeral" } },
    { type: "text", text: userContext(ctx) },
  ];
}
