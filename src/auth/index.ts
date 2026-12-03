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
 * Plano, exclusão pendente e admin vêm de `account_context()` (uma consulta).
 * Conta com exclusão agendada fica desativada: tratada como sem sessão.
 * Admin tem acesso total, acima de qualquer plano, só depois dos 2 fatores
 * (o banco confere: TOTP confirmado nas últimas 12 horas).
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims || claims.is_anonymous) return null;

  const { data: context } = await supabase.rpc("account_context");
  if (context?.deletion_pending === true) return null;
  const isAdmin = context?.is_admin === true && context?.admin_verified === true;
  const plan = plans.find((p) => p.id === context?.plan);

  const email = text(claims.email) ?? "";
  const meta = claims.user_metadata ?? {};
  const displayName = text(context?.display_name);
  return {
    // o e-mail nunca vira nome: sem nome de exibição nem nome da conta Google, fica vazio
    user: { id: claims.sub, email, displayName, name: displayName ?? text(meta.full_name) ?? text(meta.name) ?? "" },
    plan: plan?.id ?? null,
    access: isAdmin ? "pro" : (plan?.access ?? "member"),
    isAdmin,
    adminPending: context?.is_admin === true && !isAdmin,
  };
});

export type AreaAccess = { allowed: true } | { allowed: false; reason: "unauthenticated" | "plan" };

/** Regra de acesso a uma área: aberta, exige login ou exige um plano. */
export function checkAreaAccess(area: AreaDefinition, session: Session | null): AreaAccess {
  if (area.access === "public") return { allowed: true };
  if (!session) return { allowed: false, reason: "unauthenticated" };
  return satisfies(session.access, area.access) ? { allowed: true } : { allowed: false, reason: "plan" };
}
