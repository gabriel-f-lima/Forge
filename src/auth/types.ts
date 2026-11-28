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
  /** Administrador: acesso total e painel em /admin. */
  isAdmin: boolean;
}
