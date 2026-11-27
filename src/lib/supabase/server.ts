import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cookieOptions, supabaseConfig } from "./config";

/**
 * Cliente Supabase para Server Components, Server Actions e Route Handlers.
 * Retorna null enquanto o projeto não estiver configurado.
 */
export async function createClient() {
  // ler cookies antes de tudo torna a página dinâmica mesmo sem configuração —
  // nenhuma tela que depende de sessão pode ser pré-renderizada no build
  const store = await cookies();
  const config = supabaseConfig();
  if (!config) return null;

  return createServerClient(config.url, config.key, {
    cookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll(toSet) {
        try {
          toSet.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Components não gravam cookies — o proxy renova a sessão.
        }
      },
    },
  });
}
