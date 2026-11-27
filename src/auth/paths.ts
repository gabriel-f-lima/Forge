import { routes } from "@/config/site";

const BASE = "http://forge.local";

/**
 * Destino pós-login seguro: apenas caminhos internos. Bloqueia redirecionamento
 * aberto (`//site`, `/\site`, `https://…`, caracteres de controle) e laços
 * de volta para as telas de autenticação.
 */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return routes.start;
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE || /^\/(entrar|auth)(\/|$)/.test(url.pathname)) return routes.start;
    return url.pathname + url.search;
  } catch {
    return routes.start;
  }
}

export function signInPath(next: string): string {
  return `${routes.signIn}?next=${encodeURIComponent(next)}`;
}
