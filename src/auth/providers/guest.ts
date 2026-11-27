import type { AuthProvider } from "../types";

/**
 * Provedor provisório: nenhum usuário autenticado (modo visitante).
 * Substitua por um provedor real quando a autenticação for especificada.
 */
export const guestProvider: AuthProvider = {
  async getSession() {
    return null;
  },
  async signIn() {
    return { ok: false, error: "Autenticação ainda não disponível." };
  },
  async signOut() {},
};
