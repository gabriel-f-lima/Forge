import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { siteConfig } from "@/config/site";
import { cookieOptions, supabaseConfig } from "@/lib/supabase/config";

const siteHost = new URL(siteConfig.url).host;

/**
 * Renova a sessão a cada navegação (Server Components não gravam cookies).
 * Não decide acesso: a autorização acontece no servidor, em cada tela.
 */
export async function proxy(request: NextRequest) {
  // endereço único: www.forgebuild.com.br → forgebuild.com.br
  if (request.headers.get("host") === `www.${siteHost}`) {
    const { pathname, search } = request.nextUrl;
    return NextResponse.redirect(`https://${siteHost}${pathname}${search}`, 308);
  }

  let response = NextResponse.next({ request });
  const config = supabaseConfig();
  if (!config) return response;

  const supabase = createServerClient(config.url, config.key, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(toSet, headers) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|.*\\.(?:svg|png|jpg|jpeg|webp|avif|woff2)$).*)"],
};
