import type { AccessLevel, PlanDefinition } from "@/types/forge";

export interface ForgeUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface Session {
  user: ForgeUser;
  plan: PlanDefinition["id"] | null;
  access: AccessLevel;
  expiresAt: string;
}

/**
 * Contrato do provedor de autenticação. A implementação real (ex.: Supabase,
 * Auth.js, Clerk) entra em `auth/providers/` sem alterar o restante do app.
 */
export interface AuthProvider {
  getSession(): Promise<Session | null>;
  signIn(input: { email: string }): Promise<{ ok: boolean; error?: string }>;
  signOut(): Promise<void>;
}
