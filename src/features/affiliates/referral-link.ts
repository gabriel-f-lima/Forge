import { NextResponse, type NextRequest } from "next/server";
import { REF_COOKIE, REF_COOKIE_DAYS } from "./config";

/** Grava o tópico do afiliado (se for válido) e leva para `to` (só caminhos do próprio site). */
export function referralRedirect(request: NextRequest, raw: string, to: "/" | "/demo") {
  const code = raw.toLowerCase();
  const response = NextResponse.redirect(new URL(to, request.nextUrl.origin), 302);
  if (/^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(code)) {
    response.cookies.set(REF_COOKIE, code, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: REF_COOKIE_DAYS * 24 * 60 * 60,
    });
  }
  response.headers.set("Cache-Control", "no-store");
  return response;
}
