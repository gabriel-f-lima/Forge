import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { createClient } from "@/lib/supabase/server";

export type AdminGate = { state: "ok" } | { state: "verify" } | { state: "enroll"; recentLogin: boolean };

type Claims = { amr?: unknown } | undefined;

/** Algum login (e-mail, Google ou código) nos últimos `seconds` segundos, pelo `amr` do token. */
export function recentlyAuthenticated(claims: Claims, seconds: number): boolean {
  const since = Date.now() / 1000 - seconds;
  return Array.isArray(claims?.amr) && claims.amr.some((m) => typeof m?.timestamp === "number" && m.timestamp > since);
}

/**
 * Situação do admin na requisição atual. `null`: não é admin (a página responde 404).
 * O banco é a barreira de verdade: toda função de admin exige TOTP de até 12 horas.
 */
export const adminGate = cache(async (): Promise<AdminGate | null> => {
  const session = await getSession();
  if (!session || (!session.isAdmin && !session.adminPending)) return null;
  if (session.isAdmin) return { state: "ok" };
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (factors?.totp.length) return { state: "verify" };
  const { data } = await supabase.auth.getClaims();
  return { state: "enroll", recentLogin: recentlyAuthenticated(data?.claims, 600) };
});

/** Início de toda página de admin: sem login vai para o login; quem não é admin recebe 404. */
export async function guardAdmin(path: string): Promise<AdminGate> {
  if (!(await getSession())) redirect(signInPath(path));
  const gate = await adminGate();
  if (!gate) notFound(); // não revela que a página existe
  return gate;
}
