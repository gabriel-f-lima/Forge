import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/auth/paths";
import { destinationAfterSignIn } from "@/auth/reactivate";
import { createClient } from "@/lib/supabase/server";

/** Retorno do Google: troca o código de uso único pela sessão. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const supabase = code ? await createClient() : null;

  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const destination = await destinationAfterSignIn(supabase, safeNext(searchParams.get("next")));
      return NextResponse.redirect(new URL(destination, origin));
    }
  }
  return NextResponse.redirect(new URL("/entrar?erro=google", origin));
}
