import { getSession } from "@/auth";
import { sitesContext } from "@/features/sites/server";
import { UUID } from "@/lib/http/same-origin";
import { AgentChat } from "./AgentChat";
import { agentEffort, parseUsage } from "./server";
import type { AgentConversationItem, AgentMessage } from "./types";

/** Carrega conversas, uso do dia e (se pedida no endereço) uma conversa aberta. */
export async function AgentPage({ conversationId, prefill = "" }: { conversationId: string | null; prefill?: string }) {
  const [ctx, session] = await Promise.all([sitesContext(), getSession()]);
  if (!ctx || !session) return null;
  const wanted = conversationId && UUID.test(conversationId) ? conversationId : null;
  const [list, usage, open] = await Promise.all([
    ctx.supabase.rpc("agent_conversations_list"),
    ctx.supabase.rpc("agent_usage"),
    wanted ? ctx.supabase.rpc("agent_conversation", { cid: wanted }) : Promise.resolve({ data: null }),
  ]);
  const conversations: AgentConversationItem[] = Array.isArray(list.data) ? list.data : [];
  const initial = open.data
    ? { id: String(open.data.id), title: String(open.data.title), messages: (Array.isArray(open.data.messages) ? open.data.messages : []) as AgentMessage[] }
    : null;
  return (
    <AgentChat
      initialConversations={conversations}
      initialConversation={initial}
      initialUsage={parseUsage(usage.data)}
      effort={agentEffort(session)}
      canUpgrade={!session.isAdmin && session.plan !== "forge"}
      initialInput={prefill}
    />
  );
}
