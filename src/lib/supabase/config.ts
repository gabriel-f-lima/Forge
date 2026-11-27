import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * Configuração do Supabase. Variáveis sem `NEXT_PUBLIC_`: nunca entram no
 * bundle do navegador — todo acesso ao Supabase acontece no servidor.
 * Nunca use aqui a chave secreta (service_role).
 */
export function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

/** Cookies de sessão inacessíveis ao JavaScript da página (httpOnly). */
export const cookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};
