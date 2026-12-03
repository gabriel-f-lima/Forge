import type { AccessLevel, PlanDefinition } from "@/types/forge";

export interface ForgeUser {
  id: string;
  /** Nome para mostrar: o de exibição (Configurações → Perfil) ou o da conta Google. Nunca o e-mail; vazio quando não há. */
  name: string;
  /** Nome de exibição escolhido pela pessoa (null = não escolheu). */
  displayName: string | null;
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
