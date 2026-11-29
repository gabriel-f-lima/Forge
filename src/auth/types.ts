import type { AccessLevel, PlanDefinition } from "@/types/forge";

export interface ForgeUser {
  id: string;
  name: string;
  email: string;
}

export interface Session {
  user: ForgeUser;
  plan: PlanDefinition["id"] | null;
  access: AccessLevel;
  /** Administrador com 2 fatores confirmados (até 12 h): acesso total e painel em /admin. */
  isAdmin: boolean;
  /** Está na lista de admins, mas ainda precisa do código do app autenticador. */
  adminPending: boolean;
}
