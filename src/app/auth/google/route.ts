import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/auth/paths";
import { createClient } from "@/lib/supabase/server";

/** Inicia o login com Google (PKCE: o verificador fica num cookie httpOnly). */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const supabase = await createClient();
  if (!supabase) return NextResponse.redirect(new URL("/entrar?erro=indisponivel", origin));

  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", safeNext(searchParams.get("next")));

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.href },
  });
  if (error || !data.url) return NextResponse.redirect(new URL("/entrar?erro=google", origin));
  return NextResponse.redirect(data.url);
}
