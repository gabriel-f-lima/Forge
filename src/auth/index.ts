import { cache } from "react";
import { plans } from "@/data/plans";
import { satisfies } from "@/domain/access";
import { createClient } from "@/lib/supabase/server";
import type { AreaDefinition } from "@/types/forge";
import type { Session } from "./types";

export type { ForgeUser, Session } from "./types";

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/**
 * Sessão da requisição atual, validada no servidor: `getClaims()` verifica a
 * assinatura do token (nunca confie em `getSession()` no servidor).
 * O plano vem da tabela `subscriptions`, que o usuário só pode ler.
 * Conta com exclusão agendada fica desativada: tratada como sem sessão.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims || claims.is_anonymous) return null;

  const [{ data: subscription }, { data: deletion }] = await Promise.all([
    supabase.from("subscriptions").select("plan").eq("user_id", claims.sub).eq("status", "active").maybeSingle(),
    supabase.from("account_deletions").select("user_id").eq("user_id", claims.sub).maybeSingle(),
  ]);
  if (deletion) return null;
  const plan = plans.find((p) => p.id === subscription?.plan);

  const email = text(claims.email) ?? "";
  const meta = claims.user_metadata ?? {};
  return {
    user: { id: claims.sub, email, name: text(meta.full_name) ?? text(meta.name) ?? email.split("@")[0] },
    plan: plan?.id ?? null,
    access: plan?.access ?? "member",
  };
});

export type AreaAccess = { allowed: true } | { allowed: false; reason: "unauthenticated" | "plan" };

/** Regra de acesso a uma área: aberta, exige login ou exige um plano. */
export function checkAreaAccess(area: AreaDefinition, session: Session | null): AreaAccess {
  if (area.access === "public") return { allowed: true };
  if (!session) return { allowed: false, reason: "unauthenticated" };
  return satisfies(session.access, area.access) ? { allowed: true } : { allowed: false, reason: "plan" };
}
