import { NextResponse, type NextRequest } from "next/server";
import { REF_COOKIE, REF_COOKIE_DAYS } from "@/features/affiliates/config";

/**
 * Link de afiliado: forgebuild.com.br/r/<tópico>. Guarda o tópico num cookie
 * (30 dias, só o servidor lê) e leva para a página inicial. A conta só é ligada
 * ao afiliado no primeiro login (e se for nova).
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase();
  const response = NextResponse.redirect(new URL("/", request.nextUrl.origin), 302);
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
