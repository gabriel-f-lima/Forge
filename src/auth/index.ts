import { satisfies } from "@/domain/access";
import type { AreaDefinition } from "@/types/forge";
import { guestProvider } from "./providers/guest";
import type { AuthProvider, Session } from "./types";

export type { AuthProvider, ForgeUser, Session } from "./types";

/** Provedor ativo — ponto único de troca da implementação de autenticação. */
const provider: AuthProvider = guestProvider;

export function getSession(): Promise<Session | null> {
  return provider.getSession();
}

export type AreaAccess = { allowed: true } | { allowed: false; reason: "unauthenticated" | "plan" };

/**
 * Regra de acesso a uma área. Enquanto a plataforma está em construção
 * (`enforce = false`), as telas mostram o requisito sem bloquear a navegação.
 */
export function checkAreaAccess(area: AreaDefinition, session: Session | null): AreaAccess {
  if (area.access === "public") return { allowed: true };
  if (!session) return { allowed: false, reason: "unauthenticated" };
  return satisfies(session.access, area.access) ? { allowed: true } : { allowed: false, reason: "plan" };
}

export const authConfig = {
  /** Quando true, áreas protegidas redirecionam visitantes. */
  enforce: false,
} as const;
