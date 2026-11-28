import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/auth/paths";
import { destinationAfterSignIn } from "@/auth/reactivate";
import { createClient } from "@/lib/supabase/server";

/** Só códigos curtos e previsíveis (ex.: "server_error") seguem para a tela de login. */
const reason = (value: string | null | undefined) => (value && /^[a-z_]{1,40}$/.test(value) ? value : "desconhecido");

/** Retorno do Google: troca o código de uso único pela sessão. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  let failure = searchParams.get("error_code") ?? searchParams.get("error") ?? "sem_codigo";

  const supabase = code ? await createClient() : null;
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const destination = await destinationAfterSignIn(supabase, safeNext(searchParams.get("next")));
      return NextResponse.redirect(new URL(destination, origin));
    }
    failure = error.code ?? "troca_falhou";
  }

  console.error("[auth] login com Google falhou:", failure, searchParams.get("error_description") ?? "");
  return NextResponse.redirect(new URL(`/entrar?erro=google&motivo=${reason(failure)}`, origin));
}
