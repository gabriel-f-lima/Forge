"use server";

import { sitesContext } from "@/features/sites/server";
import { UUID } from "@/lib/http/same-origin";
import { agentError } from "./server";
import type { AgentMessage } from "./types";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/** Mensagens de uma conversa (só do dono; o banco confere). */
export async function loadConversationAction(id: unknown): Promise<Result<{ id: string; title: string; messages: AgentMessage[] }>> {
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: agentError("not_found") };
  const ctx = await sitesContext();
  if (!ctx) return { ok: false, error: agentError("not_authenticated") };
  const { data, error } = await ctx.supabase.rpc("agent_conversation", { cid: id });
  if (error || !data) return { ok: false, error: agentError(error?.message ?? "not_found") };
  return { ok: true, data: { id: String(data.id), title: String(data.title), messages: Array.isArray(data.messages) ? data.messages : [] } };
}

export async function renameConversationAction(id: unknown, title: unknown): Promise<Result<null>> {
  if (typeof id !== "string" || !UUID.test(id) || typeof title !== "string" || title.length > 200) return { ok: false, error: agentError("invalid_title") };
  const ctx = await sitesContext();
  if (!ctx) return { ok: false, error: agentError("not_authenticated") };
  const { error } = await ctx.supabase.rpc("agent_conversation_rename", { cid: id, new_title: title });
  return error ? { ok: false, error: agentError(error.message) } : { ok: true, data: null };
}

export async function deleteConversationAction(id: unknown): Promise<Result<null>> {
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: agentError("not_found") };
  const ctx = await sitesContext();
  if (!ctx) return { ok: false, error: agentError("not_authenticated") };
  const { error } = await ctx.supabase.rpc("agent_conversation_delete", { cid: id });
  return error ? { ok: false, error: agentError(error.message) } : { ok: true, data: null };
}
