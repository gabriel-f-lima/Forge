"use server";

import { sitesContext } from "@/features/sites/server";

/** Sites da conta para a busca (Ctrl/⌘+K): só id e nome, até 60. */
export async function commandSitesAction(): Promise<{ id: string; name: string }[]> {
  const ctx = await sitesContext();
  if (!ctx) return [];
  const { data } = await ctx.supabase.rpc("list_sites");
  return ((data ?? []) as { id?: unknown; name?: unknown }[])
    .filter((s): s is { id: string; name: string } => typeof s.id === "string" && typeof s.name === "string")
    .slice(0, 60)
    .map((s) => ({ id: s.id, name: s.name }));
}
